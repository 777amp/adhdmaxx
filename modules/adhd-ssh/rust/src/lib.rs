//! N-D03: one SSH command or SFTP operation per call. C ABI: JSON in, JSON out.
pub mod git;

use std::ffi::{c_char, CStr, CString};
use std::sync::{Arc, Mutex};
use std::time::Duration;

use russh::client::{self, AuthResult};
use russh::keys::{decode_secret_key, HashAlg, PrivateKeyWithHashAlg, PublicKeyOrCertificate};
use russh::ChannelMsg;
use base64::{engine::general_purpose::STANDARD, Engine};
use russh_sftp::client::SftpSession;
use tokio::io::{AsyncReadExt, AsyncWriteExt};
use serde::Deserialize;
use serde_json::{json, Value};

const MAX_OUTPUT: usize = 1024 * 1024;
const MAX_FILE: usize = 5 * 1024 * 1024;
const MAX_ENTRIES: usize = 5_000;

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Request {
    host: String,
    port: Option<u16>,
    username: String,
    password: Option<String>,
    private_key: Option<String>,
    passphrase: Option<String>,
    /// Absent: run `command`. Otherwise an SFTP operation on `path`.
    op: Option<String>,
    command: Option<String>,
    path: Option<String>,
    to: Option<String>,
    /// File content for sftp write: text, or base64 when encoding says so.
    data: Option<String>,
    encoding: Option<String>,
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

    let reply = match &r.op {
        None => command(&session, r).await?,
        Some(op) => sftp(&session, r, op).await?,
    };
    let _ = session.disconnect(russh::Disconnect::ByApplication, "", "en").await;
    Ok(reply)
}

fn required<'a>(value: &'a Option<String>, name: &str) -> Result<&'a str, Failure> {
    value.as_deref().ok_or_else(|| Failure("input", format!("{name} is required")))
}

async fn command(session: &client::Handle<Server>, r: &Request) -> Result<Value, Failure> {
    let command = required(&r.command, "command")?;
    let mut channel = session.channel_open_session().await?;
    channel.exec(true, command.as_bytes()).await?;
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
    Ok(json!({
        "stdout": String::from_utf8_lossy(&out),
        "stderr": String::from_utf8_lossy(&err),
        "code": code,
    }))
}

fn remote(e: russh_sftp::client::error::Error) -> Failure {
    Failure("sftp", e.to_string())
}

fn io(e: std::io::Error) -> Failure {
    Failure("sftp", e.to_string())
}

async fn sftp(session: &client::Handle<Server>, r: &Request, op: &str) -> Result<Value, Failure> {
    let path = required(&r.path, "path")?;
    let channel = session.channel_open_session().await?;
    channel.request_subsystem(true, "sftp").await?;
    let files = SftpSession::new(channel.into_stream()).await.map_err(remote)?;
    let reply = match op {
        "list" => {
            let mut entries = Vec::new();
            for entry in files.read_dir(path).await.map_err(remote)? {
                if entries.len() == MAX_ENTRIES {
                    return Err(Failure("size", "More than 5000 entries".into()));
                }
                let meta = entry.metadata();
                let kind = if meta.is_dir() {
                    "dir"
                } else if meta.is_symlink() {
                    "link"
                } else {
                    "file"
                };
                entries.push(json!({
                    "name": entry.file_name().to_string(),
                    "type": kind,
                    "size": meta.size.unwrap_or(0),
                    "modified": meta.mtime,
                }));
            }
            json!({ "entries": entries })
        }
        "read" => {
            let file = files.open(path).await.map_err(remote)?;
            let mut data = Vec::new();
            file.take(MAX_FILE as u64 + 1).read_to_end(&mut data).await.map_err(io)?;
            if data.len() > MAX_FILE {
                return Err(Failure("size", "File is larger than 5 MB".into()));
            }
            if r.encoding.as_deref() == Some("base64") {
                json!({ "data": STANDARD.encode(data) })
            } else {
                let text = String::from_utf8(data)
                    .map_err(|_| Failure("input", "Not UTF-8 text; use encoding: 'base64'".into()))?;
                json!({ "data": text })
            }
        }
        "write" => {
            let input = required(&r.data, "data")?;
            let data = if r.encoding.as_deref() == Some("base64") {
                STANDARD.decode(input).map_err(|e| Failure("input", e.to_string()))?
            } else {
                input.as_bytes().to_vec()
            };
            if data.len() > MAX_FILE {
                return Err(Failure("size", "File is larger than 5 MB".into()));
            }
            let mut file = files.create(path).await.map_err(remote)?;
            file.write_all(&data).await.map_err(io)?;
            file.shutdown().await.map_err(io)?;
            json!({})
        }
        "mkdir" => {
            files.create_dir(path).await.map_err(remote)?;
            json!({})
        }
        "rename" => {
            files.rename(path, required(&r.to, "to")?).await.map_err(remote)?;
            json!({})
        }
        "remove" => {
            // One file or one empty folder; never recursive.
            if files.symlink_metadata(path).await.map_err(remote)?.is_dir() {
                files.remove_dir(path).await.map_err(remote)?;
            } else {
                files.remove_file(path).await.map_err(remote)?;
            }
            json!({})
        }
        _ => return Err(Failure("input", format!("Unknown operation {op}"))),
    };
    let _ = files.close().await;
    Ok(reply)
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
