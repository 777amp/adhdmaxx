//! N-D03: one SSH command per call. C ABI: JSON in, JSON out.
use std::ffi::{c_char, CStr, CString};
use std::sync::{Arc, Mutex};
use std::time::Duration;

use russh::client::{self, AuthResult};
use russh::keys::{decode_secret_key, HashAlg, PrivateKeyWithHashAlg, PublicKeyOrCertificate};
use russh::ChannelMsg;
use serde::Deserialize;
use serde_json::{json, Value};

const MAX_OUTPUT: usize = 1024 * 1024;

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Request {
    host: String,
    port: Option<u16>,
    username: String,
    password: Option<String>,
    private_key: Option<String>,
    passphrase: Option<String>,
    command: String,
    /// Expected server key fingerprint ("SHA256:..."). Absent: accept and report it.
    host_key: Option<String>,
    timeout_ms: Option<u64>,
}

struct Failure(&'static str, String);

impl From<russh::Error> for Failure {
    fn from(e: russh::Error) -> Self {
        Failure("network", e.to_string())
    }
}

struct Server {
    expected: Option<String>,
    seen: Arc<Mutex<Option<String>>>,
}

impl client::Handler for Server {
    type Error = russh::Error;

    async fn check_server_key(&mut self, key: &PublicKeyOrCertificate) -> Result<bool, Self::Error> {
        let print = match key {
            PublicKeyOrCertificate::PublicKey { key, .. } => key.fingerprint(HashAlg::Sha256).to_string(),
            // Host certificates are not supported yet.
            _ => return Ok(false),
        };
        let trusted = self.expected.as_ref().map_or(true, |e| *e == print);
        *self.seen.lock().unwrap() = Some(print);
        Ok(trusted)
    }
}

async fn execute(r: &Request, seen: Arc<Mutex<Option<String>>>) -> Result<Value, Failure> {
    let handler = Server { expected: r.host_key.clone(), seen: seen.clone() };
    let config = Arc::new(client::Config::default());
    let mut session = client::connect(config, (r.host.as_str(), r.port.unwrap_or(22)), handler)
        .await
        .map_err(|e| {
            let print = seen.lock().unwrap().clone();
            match (&r.host_key, print) {
                (Some(expected), Some(got)) if *expected != got => {
                    Failure("hostKey", "The server key changed".into())
                }
                _ => Failure::from(e),
            }
        })?;

    let auth = if let Some(pem) = &r.private_key {
        let key = decode_secret_key(pem, r.passphrase.as_deref())
            .map_err(|e| Failure("key", e.to_string()))?;
        let hash = session.best_supported_rsa_hash().await?.flatten();
        session
            .authenticate_publickey(&r.username, PrivateKeyWithHashAlg::new(Arc::new(key), hash))
            .await?
    } else if let Some(password) = &r.password {
        session.authenticate_password(&r.username, password).await?
    } else {
        return Err(Failure("auth", "Give a password or a privateKey".into()));
    };
    if !matches!(auth, AuthResult::Success) {
        return Err(Failure("auth", "The server refused the login".into()));
    }

    let mut channel = session.channel_open_session().await?;
    channel.exec(true, r.command.as_bytes()).await?;
    let (mut out, mut err, mut code) = (Vec::new(), Vec::new(), None);
    while let Some(message) = channel.wait().await {
        match message {
            ChannelMsg::Data { ref data } => out.extend_from_slice(data),
            ChannelMsg::ExtendedData { ref data, .. } => err.extend_from_slice(data),
            ChannelMsg::ExitStatus { exit_status } => code = Some(exit_status),
            ChannelMsg::Failure => return Err(Failure("exec", "The server refused the command".into())),
            _ => {}
        }
        if out.len() + err.len() > MAX_OUTPUT {
            return Err(Failure("size", "Output is larger than 1 MB".into()));
        }
    }
    let _ = session.disconnect(russh::Disconnect::ByApplication, "", "en").await;
    Ok(json!({
        "stdout": String::from_utf8_lossy(&out),
        "stderr": String::from_utf8_lossy(&err),
        "code": code,
    }))
}

/// Runs one request and always returns a JSON reply.
pub fn run(input: &str) -> String {
    let seen = Arc::new(Mutex::new(None));
    let result = (|| {
        let r: Request = serde_json::from_str(input).map_err(|e| Failure("input", e.to_string()))?;
        let limit = Duration::from_millis(r.timeout_ms.unwrap_or(30_000).clamp(1_000, 120_000));
        let runtime = tokio::runtime::Builder::new_current_thread()
            .enable_all()
            .build()
            .map_err(|e| Failure("network", e.to_string()))?;
        runtime.block_on(async {
            tokio::time::timeout(limit, execute(&r, seen.clone()))
                .await
                .unwrap_or_else(|_| Err(Failure("timeout", "Timed out".into())))
        })
    })();
    let host_key = seen.lock().unwrap().clone();
    let mut reply = match result {
        Ok(mut value) => {
            value["ok"] = json!(true);
            value
        }
        Err(Failure(code, message)) => json!({ "ok": false, "error": code, "message": message }),
    };
    reply["hostKey"] = json!(host_key);
    reply.to_string()
}

/// # Safety
/// `input` must be a NUL-terminated string. Free the result with `adhd_ssh_free`.
#[no_mangle]
pub unsafe extern "C" fn adhd_ssh_run(input: *const c_char) -> *mut c_char {
    let input = unsafe { CStr::from_ptr(input) }.to_string_lossy().into_owned();
    let reply = std::panic::catch_unwind(|| run(&input)).unwrap_or_else(|_| {
        r#"{"ok":false,"error":"internal","message":"SSH core failed"}"#.into()
    });
    CString::new(reply).map_or(std::ptr::null_mut(), CString::into_raw)
}

/// # Safety
/// `reply` must come from `adhd_ssh_run`, and is freed once.
#[no_mangle]
pub unsafe extern "C" fn adhd_ssh_free(reply: *mut c_char) {
    if !reply.is_null() {
        drop(unsafe { CString::from_raw(reply) });
    }
}
