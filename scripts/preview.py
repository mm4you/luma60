"""Serve the Luma60 build and refresh it when local source changes."""
import argparse
import hashlib
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import re
import shutil
import subprocess
from threading import Lock

ROOT = Path(__file__).resolve().parents[1]
SOURCE_SUFFIXES = {".ps1", ".js", ".css", ".html", ".json", ".svg", ".woff2"}
POLL = """<script src="/__reload.js" defer></script>"""
CLIENT = """const version = document.querySelector('meta[name=luma-preview]').content;
let changing = false;
setInterval(async () => {
  if (changing) return;
  try {
    const response = await fetch('/__version', {cache:'no-store'});
    if (response.ok && (await response.text()) !== version) {
      changing = true;
      location.reload();
    }
  } catch (error) { /* Keep the current preview during a build. */ }
}, 1600);"""

class Preview:
    def __init__(self, folder):
        self.folder = folder
        self.snapshot = None
        self.page = None
        self.version = None

    def refresh(self):
        sources = (file for folder in ("src", "assets", "presets", "scripts")
                   for file in (ROOT / folder).rglob("*")
                   if file.is_file() and file.suffix in SOURCE_SUFFIXES)
        current = {str(file):file.stat().st_mtime_ns for file in sources}
        if current == self.snapshot:
            return
        self.snapshot = current
        powershell = shutil.which("pwsh") or shutil.which("powershell")
        try:
            subprocess.run([powershell, "-NoProfile", "-File", str(ROOT / "scripts/Build.ps1"),
                            "-WebOnly", "-OutputDirectory", str(self.folder)],
                           check=True, capture_output=True, timeout=12)
        except (subprocess.SubprocessError, OSError) as error:
            print(f"Preview build failed: {error}", flush=True)
            if self.page is None:
                raise
            return
        raw = (self.folder / "Luma60.html").read_text(encoding="utf-8")
        self.version = hashlib.sha256(raw.encode()).hexdigest()
        raw = re.sub(r"script-src ([^;]+)",r"script-src \1 'self'",raw,count=1)
        raw = raw.replace("connect-src 'none'","connect-src 'self'",1)
        raw = raw.replace("</head>",f'<meta name="luma-preview" content="{self.version}"></head>',1)
        self.page = raw.replace("</body>",POLL+"</body>",1)

def serve(port, output):
    preview = Preview(output)
    preview.refresh()
    guard = Lock()

    class Handler(BaseHTTPRequestHandler):
        def do_GET(self):
            if self.headers.get("Host") != f"127.0.0.1:{port}":
                self.send_error(403)
                return
            try:
                if self.path in ("/", "/__version"):
                    with guard:
                        preview.refresh()
                if self.path == "/":
                    self.respond(preview.page, "text/html")
                elif self.path == "/__version":
                    self.respond(preview.version,"text/plain")
                elif self.path == "/__reload.js":
                    self.respond(CLIENT,"text/javascript")
                else:
                    self.send_error(404)
            except (subprocess.SubprocessError, OSError):
                self.send_error(503, "Build in progress")

        def respond(self, body, media_type):
            data = body.encode()
            self.send_response(200)
            self.send_header("Content-Type", f"{media_type}; charset=utf-8")
            self.send_header("Content-Length", str(len(data)))
            self.send_header("Cache-Control", "no-store")
            self.send_header("X-Content-Type-Options", "nosniff")
            self.send_header("X-Frame-Options", "DENY")
            self.end_headers()
            self.wfile.write(data)

        def log_message(self, *_):
            pass

    with ThreadingHTTPServer(("127.0.0.1", port), Handler) as server:
        print(f"Luma60 preview at http://127.0.0.1:{port}/", flush=True)
        server.serve_forever()

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port",type=int,default=46160)
    parser.add_argument("--output",type=Path,default=ROOT/"dist"/"preview")
    config = parser.parse_args()
    serve(config.port,config.output.resolve())
