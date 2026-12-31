#!/usr/bin/env python3
"""End-to-end host.git test against a local password-protected `git http-backend`."""
import base64, json, os, subprocess, tempfile, threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

CRATE = Path(__file__).resolve().parents[1]
top = Path(tempfile.mkdtemp())
srv, base = top / "srv", top / "phone"

def sh(*args, cwd=None):
    return subprocess.run(args, cwd=cwd, check=True, capture_output=True, text=True).stdout

sh("git", "init", "--bare", "-b", "main", str(srv / "r.git"))
sh("git", "config", "http.receivepack", "true", cwd=srv / "r.git")
other = top / "other"
sh("git", "clone", str(srv / "r.git"), str(other))
def theirs(name, text):
    (other / name).write_text(text)
    sh("git", "add", "-A", cwd=other)
    sh("git", "-c", "user.name=o", "-c", "user.email=o@x", "commit", "-qm", name, cwd=other)
    sh("git", "push", "-q", "origin", "HEAD:main", cwd=other)
theirs("a.txt", "one\n")

class Handler(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self): self.cgi()
    def do_POST(self): self.cgi()
    def cgi(self):
        if self.headers.get("Authorization") != "Basic " + base64.b64encode(b"x-access-token:pw").decode():
            self.send_response(401); self.send_header("Content-Length", "0"); self.end_headers(); return
        path, _, query = self.path.partition("?")
        if "Content-Length" in self.headers:
            body = self.rfile.read(int(self.headers["Content-Length"]))
        else:
            body = b""
        env = dict(os.environ, GIT_PROJECT_ROOT=str(srv), GIT_HTTP_EXPORT_ALL="1", PATH_INFO=path,
                   QUERY_STRING=query, REQUEST_METHOD=self.command, REMOTE_USER="u",
                   CONTENT_TYPE=self.headers.get("Content-Type", ""), CONTENT_LENGTH=str(len(body)))
        out = subprocess.run(["git", "http-backend"], input=body, env=env, capture_output=True).stdout
        head, _, data = out.partition(b"\r\n\r\n")
        headers = dict(line.split(": ", 1) for line in head.decode().split("\r\n"))
        self.send_response(int(headers.pop("Status", "200").split()[0]))
        for k, v in headers.items(): self.send_header(k, v)
        self.send_header("Content-Length", str(len(data))); self.end_headers(); self.wfile.write(data)

server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
threading.Thread(target=server.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{server.server_port}/r.git"
sh("cargo", "build", "-q", "--example", "git", cwd=CRATE)
exe = Path(os.environ.get("CARGO_TARGET_DIR", CRATE / "target")) / "debug/examples/git"

def git(op, **kw):
    req = {"op": op, "repo": "r", "token": "pw", "name": "me", "email": "me@x", **kw}
    return json.loads(sh(str(exe), str(base), json.dumps(req)))
def ok(op, **kw):
    reply = git(op, **kw); assert reply["ok"], (op, reply); return reply["result"]
def fails(code, op, **kw):
    reply = git(op, **kw); assert not reply["ok"] and reply["error"] == code, (op, code, reply)

assert not git("clone", url=url, repo="no", token="bad")["ok"] and not (base / "no").exists()
assert ok("clone", url=url) == {"branch": "main"}
assert ok("repos") == ["r"]
assert ok("read", path="a.txt") == "one\n"
assert ok("commit", message="nothing") is None
ok("write", path="d/b.txt", data="maxx")
assert ok("status")["changes"] == [{"path": "d/b.txt", "state": "new"}]
assert ok("commit", message="add b")["id"]
ok("push")
assert sh("git", "show", "main:d/b.txt", cwd=srv / "r.git") == "maxx"
sh("git", "pull", "-q", cwd=other)
theirs("c.txt", "c\n")
assert ok("pull")["result"] == "updated" and ok("read", path="c.txt") == "c\n"
assert ok("pull")["result"] == "current"
theirs("e.txt", "e\n")
ok("write", path="f.txt", data="f"); ok("commit", message="f")
fails("conflict", "push")
assert ok("pull")["result"] == "merged"
ok("push")
assert ok("status")["changes"] == []
sh("git", "pull", "-q", cwd=other)
theirs("a.txt", "theirs\n")
ok("write", path="a.txt", data="mine\n"); ok("commit", message="mine")
fails("conflict", "pull")
assert ok("read", path="a.txt") == "mine\n" and ok("status")["changes"] == []
ok("remove", path="d/b.txt")
assert ok("status")["changes"] == [{"path": "d/b.txt", "state": "deleted"}]
ok("commit", message="rm")
assert ok("checkout", branch="side", create=True) == {"branch": "side"}
ok("push")
assert ok("log", limit=1)[0]["message"] == "rm"
for bad in ["../x", "/etc/passwd", ".git/config", "a/.GIT/x"]:
    fails("input", "read", path=bad)
os.symlink("/etc", base / "r/out")
fails("input", "read", path="out/hostname")
fails("input", "status", repo="../r")
fails("missing", "status", repo="none")
ok("delete"); assert ok("repos") == []
server.shutdown()
print("host.git end-to-end: PASS")
