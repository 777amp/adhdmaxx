//! N-D04: host.git. libgit2 does the protocol; HTTP(S) goes through ureq (rustls), so no OpenSSL.
use std::cell::RefCell;
use std::ffi::{c_char, CStr, CString};
use std::fs;
use std::io::{self, Read, Write};
use std::path::{Component, Path, PathBuf};
use std::sync::Once;
use std::time::{Duration, Instant};

use base64::{engine::general_purpose::STANDARD, Engine};
use git2::build::{CheckoutBuilder, RepoBuilder};
use git2::transport::{Service, SmartSubtransport, SmartSubtransportStream, Transport};
use git2::{BranchType, FetchOptions, PushOptions, RemoteCallbacks, Repository, Signature, Status, StatusOptions};
use serde::Deserialize;
use serde_json::{json, Value};

const MAX_FILE: u64 = 5 * 1024 * 1024;
const MAX_ENTRIES: usize = 5_000;

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Request {
    op: String,
    repo: Option<String>,
    url: Option<String>,
    username: Option<String>,
    token: Option<String>,
    branch: Option<String>,
    create: Option<bool>,
    message: Option<String>,
    name: Option<String>,
    email: Option<String>,
    path: Option<String>,
    data: Option<String>,
    encoding: Option<String>,
    limit: Option<usize>,
    timeout_ms: Option<u64>,
}

struct Failure(&'static str, String);

impl From<git2::Error> for Failure {
    fn from(e: git2::Error) -> Self {
        let code = match (e.code(), e.class()) {
            (git2::ErrorCode::Auth, _) => "auth",
            (git2::ErrorCode::NotFound, _) => "missing",
            (_, git2::ErrorClass::Net | git2::ErrorClass::Http) => "network",
            _ => "git",
        };
        Failure(code, e.message().to_string())
    }
}

impl From<io::Error> for Failure {
    fn from(e: io::Error) -> Self {
        let code = if e.kind() == io::ErrorKind::NotFound { "missing" } else { "git" };
        Failure(code, e.to_string())
    }
}

fn bad(message: impl Into<String>) -> Failure {
    Failure("input", message.into())
}

fn required<'a>(value: &'a Option<String>, name: &str) -> Result<&'a str, Failure> {
    value.as_deref().filter(|v| !v.is_empty()).ok_or_else(|| bad(format!("{name} is required")))
}

// ---- HTTP transport -------------------------------------------------------

#[derive(Clone)]
struct Call {
    auth: Option<String>,
    deadline: Instant,
}

thread_local! {
    /// The login and time limit of the request running on this thread.
    static CALL: RefCell<Option<Call>> = const { RefCell::new(None) };
}

struct Http;

struct Exchange {
    url: String,
    /// The request type of a POST; None for the GET that lists refs.
    post: Option<&'static str>,
    call: Call,
    body: Vec<u8>,
    reply: Option<Box<dyn Read + Send>>,
}

impl SmartSubtransport for Http {
    fn action(&self, url: &str, service: Service) -> Result<Box<dyn SmartSubtransportStream>, git2::Error> {
        let call = CALL.with(|c| c.borrow().clone()).ok_or_else(|| git2::Error::from_str("No request"))?;
        let base = url.trim_end_matches('/');
        let (url, post) = match service {
            Service::UploadPackLs => (format!("{base}/info/refs?service=git-upload-pack"), None),
            Service::ReceivePackLs => (format!("{base}/info/refs?service=git-receive-pack"), None),
            Service::UploadPack => (format!("{base}/git-upload-pack"), Some("git-upload-pack")),
            Service::ReceivePack => (format!("{base}/git-receive-pack"), Some("git-receive-pack")),
        };
        Ok(Box::new(Exchange { url, post, call, body: Vec::new(), reply: None }))
    }

    fn close(&self) -> Result<(), git2::Error> {
        Ok(())
    }
}

impl Exchange {
    fn send(&mut self) -> io::Result<()> {
        let left = self.call.deadline.saturating_duration_since(Instant::now());
        if left.is_zero() {
            return Err(io::Error::new(io::ErrorKind::TimedOut, "Timed out"));
        }
        let agent: ureq::Agent = ureq::Agent::config_builder()
            .timeout_global(Some(left))
            .http_status_as_error(false)
            .user_agent("git/2.0 (ADHDMaxx)")
            .build()
            .into();
        let auth = self.call.auth.as_deref();
        let sent = match self.post {
            None => {
                let mut request = agent.get(&self.url);
                if let Some(a) = auth {
                    request = request.header("Authorization", a);
                }
                request.call()
            }
            Some(service) => {
                let mut request = agent
                    .post(&self.url)
                    .header("Content-Type", &format!("application/x-{service}-request"))
                    .header("Accept", &format!("application/x-{service}-result"));
                if let Some(a) = auth {
                    request = request.header("Authorization", a);
                }
                request.send(&self.body[..])
            }
        };
        let response = sent.map_err(|e| io::Error::other(e.to_string()))?;
        let status = response.status().as_u16();
        if status != 200 {
            return Err(io::Error::other(match status {
                401 | 403 => format!("The server refused the login (HTTP {status})"),
                404 => "Repository not found (HTTP 404). A private one needs a token".into(),
                _ => format!("The server answered HTTP {status}"),
            }));
        }
        self.reply = Some(Box::new(response.into_body().into_reader()));
        Ok(())
    }
}

impl Read for Exchange {
    fn read(&mut self, buffer: &mut [u8]) -> io::Result<usize> {
        if self.reply.is_none() {
            self.send()?;
        }
        if Instant::now() > self.call.deadline {
            return Err(io::Error::new(io::ErrorKind::TimedOut, "Timed out"));
        }
        self.reply.as_mut().map_or(Ok(0), |r| r.read(buffer))
    }
}

impl Write for Exchange {
    fn write(&mut self, data: &[u8]) -> io::Result<usize> {
        self.body.extend_from_slice(data);
        Ok(data.len())
    }

    fn flush(&mut self) -> io::Result<()> {
        Ok(())
    }
}

fn register() {
    static ONCE: Once = Once::new();
    ONCE.call_once(|| {
        for scheme in ["http", "https"] {
            // Safety: runs once, before any remote is used.
            let _ = unsafe { git2::transport::register(scheme, |remote| Transport::smart(remote, true, Http)) };
        }
    });
}

// ---- Repositories ---------------------------------------------------------

fn repo_dir(base: &Path, r: &Request) -> Result<PathBuf, Failure> {
    let name = required(&r.repo, "repo")?;
    let ok = name.len() <= 64
        && !name.starts_with('.')
        && name.chars().all(|c| c.is_ascii_alphanumeric() || "._-".contains(c));
    if !ok {
        return Err(bad("repo: up to 64 letters, digits, . _ -"));
    }
    Ok(base.join(name))
}

fn open(dir: &Path) -> Result<Repository, Failure> {
    if !dir.join(".git").is_dir() {
        return Err(Failure("missing", "No such repository; clone it first".into()));
    }
    Ok(Repository::open(dir)?)
}

/// A path inside the working tree. Never `.git`, `..`, or through a symlink.
fn inside(root: &Path, path: &str) -> Result<PathBuf, Failure> {
    let mut full = root.to_path_buf();
    for part in Path::new(path).components() {
        match part {
            Component::Normal(p) if !p.eq_ignore_ascii_case(".git") => full.push(p),
            _ => return Err(bad(format!("Bad file path: {path}"))),
        }
        if full.symlink_metadata().is_ok_and(|m| m.file_type().is_symlink()) {
            return Err(bad(format!("{path} goes through a link")));
        }
    }
    Ok(full)
}

/// The checked-out branch, also before the first commit.
fn branch_name(repo: &Repository) -> Result<String, Failure> {
    let head = repo.find_reference("HEAD")?;
    head.symbolic_target()
        .ok()
        .flatten()
        .and_then(|t| t.strip_prefix("refs/heads/"))
        .map(str::to_string)
        .ok_or_else(|| Failure("git", "HEAD is not on a branch".into()))
}

fn fetch_options<'a>() -> FetchOptions<'a> {
    let mut options = FetchOptions::new();
    let mut callbacks = RemoteCallbacks::new();
    let deadline = CALL.with(|c| c.borrow().as_ref().map(|c| c.deadline));
    callbacks.transfer_progress(move |_| deadline.is_none_or(|d| Instant::now() < d));
    options.remote_callbacks(callbacks);
    options
}

fn changes(repo: &Repository) -> Result<Vec<Value>, Failure> {
    let mut options = StatusOptions::new();
    options.include_untracked(true).recurse_untracked_dirs(true);
    let mut out = Vec::new();
    for entry in repo.statuses(Some(&mut options))?.iter() {
        let s = entry.status();
        let state = if s.intersects(Status::WT_NEW | Status::INDEX_NEW) {
            "new"
        } else if s.intersects(Status::WT_DELETED | Status::INDEX_DELETED) {
            "deleted"
        } else if s.intersects(Status::CONFLICTED) {
            "conflict"
        } else {
            "modified"
        };
        out.push(json!({ "path": String::from_utf8_lossy(entry.path_bytes()), "state": state }));
    }
    Ok(out)
}

fn clean(repo: &Repository) -> Result<(), Failure> {
    if changes(repo)?.is_empty() {
        Ok(())
    } else {
        Err(Failure("git", "There are uncommitted changes; commit them first".into()))
    }
}

fn signature<'a>(r: &Request) -> Result<Signature<'a>, Failure> {
    Ok(Signature::now(required(&r.name, "name")?, required(&r.email, "email")?)?)
}

fn clone(dir: &Path, r: &Request) -> Result<Value, Failure> {
    let url = required(&r.url, "url")?;
    if !url.starts_with("https://") && !url.starts_with("http://") {
        return Err(bad("url must start with https:// or http://"));
    }
    if dir.exists() {
        return Err(Failure("git", "A repository with this name exists".into()));
    }
    let mut builder = RepoBuilder::new();
    builder.fetch_options(fetch_options());
    if let Some(branch) = &r.branch {
        builder.branch(branch);
    }
    match builder.clone(url, dir) {
        Ok(repo) => Ok(json!({ "branch": branch_name(&repo)? })),
        Err(e) => {
            let _ = fs::remove_dir_all(dir);
            Err(e.into())
        }
    }
}

/// Fetch, then fast-forward or merge. Conflicts change nothing.
fn pull(repo: &Repository, r: &Request) -> Result<Value, Failure> {
    let branch = branch_name(repo)?;
    repo.find_remote("origin")?.fetch(&[] as &[&str], Some(&mut fetch_options()), None)?;
    let Ok(theirs) = repo.refname_to_id(&format!("refs/remotes/origin/{branch}")) else {
        return Ok(json!({ "result": "current" }));
    };
    let incoming = repo.find_annotated_commit(theirs)?;
    let (analysis, _) = repo.merge_analysis(&[&incoming])?;
    if analysis.is_up_to_date() {
        return Ok(json!({ "result": "current" }));
    }
    clean(repo)?;
    let name = format!("refs/heads/{branch}");
    let target = repo.find_commit(theirs)?;
    if analysis.is_unborn() || analysis.is_fast_forward() {
        repo.checkout_tree(target.as_object(), Some(CheckoutBuilder::new().safe()))?;
        repo.reference(&name, theirs, true, "pull: fast-forward")?;
        return Ok(json!({ "result": "updated", "id": theirs.to_string() }));
    }
    let ours = repo.head()?.peel_to_commit()?;
    let mut merged = repo.merge_commits(&ours, &target, None)?;
    if merged.has_conflicts() {
        return Err(Failure("conflict", "Both sides changed the same lines; nothing was merged".into()));
    }
    let who = signature(r)?;
    let tree = repo.find_tree(merged.write_tree_to(repo)?)?;
    let message = format!("Merge origin/{branch}");
    // Check the files out before moving the branch, so a failure leaves it unmoved.
    repo.checkout_tree(tree.as_object(), Some(CheckoutBuilder::new().safe()))?;
    let id = repo.commit(Some("HEAD"), &who, &who, &message, &tree, &[&ours, &target])?;
    let mut index = repo.index()?;
    index.read_tree(&tree)?;
    index.write()?;
    Ok(json!({ "result": "merged", "id": id.to_string() }))
}

/// Stages every change and commits. Null when there is nothing to commit.
fn commit(repo: &Repository, r: &Request) -> Result<Value, Failure> {
    let message = required(&r.message, "message")?;
    let who = signature(r)?;
    let mut index = repo.index()?;
    index.add_all(["*"], git2::IndexAddOption::DEFAULT, None)?;
    index.update_all(["*"], None)?;
    index.write()?;
    let tree = repo.find_tree(index.write_tree()?)?;
    let parent = repo.head().ok().and_then(|h| h.peel_to_commit().ok());
    if parent.as_ref().map_or(tree.is_empty(), |p| p.tree_id() == tree.id()) {
        return Ok(Value::Null);
    }
    let parents: Vec<&git2::Commit> = parent.iter().collect();
    let id = repo.commit(Some("HEAD"), &who, &who, message, &tree, &parents)?;
    Ok(json!({ "id": id.to_string() }))
}

fn push(repo: &Repository) -> Result<Value, Failure> {
    let branch = branch_name(repo)?;
    let mut refused = None;
    {
        let mut callbacks = RemoteCallbacks::new();
        callbacks.push_update_reference(|_, status| {
            refused = status.map(str::to_string);
            Ok(())
        });
        let mut options = PushOptions::new();
        options.remote_callbacks(callbacks);
        let spec = format!("refs/heads/{branch}:refs/heads/{branch}");
        repo.find_remote("origin")?.push(&[spec], Some(&mut options)).map_err(|e| {
            if e.code() == git2::ErrorCode::NotFastForward {
                Failure("conflict", "The server has newer commits; pull first".into())
            } else {
                e.into()
            }
        })?;
    }
    match refused {
        Some(why) => Err(Failure("git", format!("The server refused the push: {why}"))),
        None => Ok(json!({ "branch": branch })),
    }
}

fn checkout(repo: &Repository, r: &Request) -> Result<Value, Failure> {
    let branch = required(&r.branch, "branch")?;
    clean(repo)?;
    let name = format!("refs/heads/{branch}");
    if repo.find_branch(branch, BranchType::Local).is_err() {
        let start = match repo.find_branch(&format!("origin/{branch}"), BranchType::Remote) {
            Ok(remote) => remote.get().peel_to_commit()?,
            Err(_) if r.create == Some(true) => repo.head()?.peel_to_commit()?,
            Err(_) => return Err(Failure("missing", format!("No branch {branch}; pass create: true"))),
        };
        repo.branch(branch, &start, false)?;
    }
    let target = repo.revparse_single(&name)?;
    repo.checkout_tree(&target, Some(CheckoutBuilder::new().safe()))?;
    repo.set_head(&name)?;
    Ok(json!({ "branch": branch }))
}

fn log(repo: &Repository, r: &Request) -> Result<Value, Failure> {
    let mut walk = repo.revwalk()?;
    let mut out = Vec::new();
    if repo.head().is_ok() {
        walk.push_head()?;
        for id in walk.take(r.limit.unwrap_or(20).clamp(1, 200)) {
            let commit = repo.find_commit(id?)?;
            out.push(json!({
                "id": commit.id().to_string(),
                "message": String::from_utf8_lossy(commit.message_bytes()),
                "author": String::from_utf8_lossy(commit.author().name_bytes()),
                "time": commit.time().seconds(),
            }));
        }
    }
    Ok(Value::Array(out))
}

fn files(root: &Path, r: &Request) -> Result<Value, Failure> {
    let path = r.path.as_deref().unwrap_or("");
    match r.op.as_str() {
        "list" => {
            let mut entries = Vec::new();
            for entry in fs::read_dir(inside(root, path)?)? {
                let entry = entry?;
                let name = entry.file_name().to_string_lossy().into_owned();
                if name.eq_ignore_ascii_case(".git") {
                    continue;
                }
                if entries.len() == MAX_ENTRIES {
                    return Err(Failure("size", "More than 5000 entries".into()));
                }
                let meta = entry.metadata()?;
                let kind = if meta.is_dir() {
                    "dir"
                } else if meta.file_type().is_symlink() {
                    "link"
                } else {
                    "file"
                };
                entries.push((name.clone(), json!({ "name": name, "type": kind, "size": meta.len() })));
            }
            entries.sort_by(|a, b| a.0.cmp(&b.0));
            Ok(Value::Array(entries.into_iter().map(|e| e.1).collect()))
        }
        "read" => {
            let full = inside(root, required(&r.path, "path")?)?;
            if fs::metadata(&full)?.len() > MAX_FILE {
                return Err(Failure("size", "File is larger than 5 MB".into()));
            }
            let data = fs::read(full)?;
            if r.encoding.as_deref() == Some("base64") {
                Ok(json!(STANDARD.encode(data)))
            } else {
                String::from_utf8(data)
                    .map(Value::String)
                    .map_err(|_| bad("Not UTF-8 text; use encoding: 'base64'"))
            }
        }
        "write" => {
            let full = inside(root, required(&r.path, "path")?)?;
            let text = r.data.as_deref().ok_or_else(|| bad("data is required"))?;
            let data = if r.encoding.as_deref() == Some("base64") {
                STANDARD.decode(text).map_err(|e| bad(e.to_string()))?
            } else {
                text.as_bytes().to_vec()
            };
            if data.len() as u64 > MAX_FILE {
                return Err(Failure("size", "File is larger than 5 MB".into()));
            }
            if let Some(parent) = full.parent() {
                fs::create_dir_all(parent)?;
            }
            fs::write(full, data)?;
            Ok(Value::Null)
        }
        _ => {
            // "remove": one file or one empty folder.
            let full = inside(root, required(&r.path, "path")?)?;
            if full.is_dir() {
                fs::remove_dir(full)?;
            } else {
                fs::remove_file(full)?;
            }
            Ok(Value::Null)
        }
    }
}

fn execute(base: &Path, r: &Request) -> Result<Value, Failure> {
    if r.op == "repos" {
        let mut names: Vec<String> = match fs::read_dir(base) {
            Ok(entries) => entries
                .filter_map(Result::ok)
                .filter(|e| e.path().join(".git").is_dir())
                .map(|e| e.file_name().to_string_lossy().into_owned())
                .collect(),
            Err(e) if e.kind() == io::ErrorKind::NotFound => Vec::new(),
            Err(e) => return Err(e.into()),
        };
        names.sort();
        return Ok(json!(names));
    }
    let dir = repo_dir(base, r)?;
    if r.op == "clone" {
        fs::create_dir_all(base)?;
        return clone(&dir, r);
    }
    let repo = open(&dir)?;
    match r.op.as_str() {
        "status" => Ok(json!({ "branch": branch_name(&repo)?, "changes": changes(&repo)? })),
        "pull" => pull(&repo, r),
        "commit" => commit(&repo, r),
        "push" => push(&repo),
        "checkout" => checkout(&repo, r),
        "log" => log(&repo, r),
        "list" | "read" | "write" | "remove" => files(&dir, r),
        "delete" => {
            drop(repo);
            fs::remove_dir_all(&dir)?;
            Ok(Value::Null)
        }
        other => Err(bad(format!("Unknown operation {other}"))),
    }
}

/// Runs one request against the repositories under `base`; always returns a JSON reply.
pub fn run(base: &str, input: &str) -> String {
    register();
    let result = (|| {
        let r: Request = serde_json::from_str(input).map_err(|e| bad(e.to_string()))?;
        let auth = r.token.as_ref().map(|token| {
            let user = r.username.as_deref().unwrap_or("x-access-token");
            format!("Basic {}", STANDARD.encode(format!("{user}:{token}")))
        });
        let limit = Duration::from_millis(r.timeout_ms.unwrap_or(60_000).clamp(1_000, 300_000));
        CALL.with(|c| *c.borrow_mut() = Some(Call { auth, deadline: Instant::now() + limit }));
        let out = execute(Path::new(base), &r);
        CALL.with(|c| *c.borrow_mut() = None);
        out
    })();
    match result {
        Ok(value) => json!({ "ok": true, "result": value }),
        Err(Failure(code, message)) => json!({ "ok": false, "error": code, "message": message }),
    }
    .to_string()
}

/// # Safety
/// Both arguments must be NUL-terminated strings. Free the result with `adhd_ssh_free`.
#[no_mangle]
pub unsafe extern "C" fn adhd_git_run(base: *const c_char, input: *const c_char) -> *mut c_char {
    let base = unsafe { CStr::from_ptr(base) }.to_string_lossy().into_owned();
    let input = unsafe { CStr::from_ptr(input) }.to_string_lossy().into_owned();
    let reply = std::panic::catch_unwind(|| run(&base, &input)).unwrap_or_else(|_| {
        r#"{"ok":false,"error":"internal","message":"Git core failed"}"#.into()
    });
    CString::new(reply).map_or(std::ptr::null_mut(), CString::into_raw)
}
