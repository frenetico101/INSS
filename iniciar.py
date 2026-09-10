"""Abre a versão pronta, sem Node/npm. Python 3.10+.
Contas e IA usam o backend opcional e variáveis do arquivo .env.
"""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit
import argparse
import json
import os
import threading
import webbrowser

ROOT = Path(__file__).resolve().parent
DIST = ROOT / "dist"

def load_environment():
    env_file = ROOT / ".env"
    if not env_file.exists():
        return
    for raw in env_file.read_text(encoding="utf-8").splitlines():
        raw = raw.strip()
        if not raw or raw.startswith("#") or "=" not in raw:
            continue
        key, value = raw.split("=", 1)
        key, value = key.strip(), value.strip()
        if key.replace("_", "").isalnum():
            os.environ.setdefault(key, value.strip("\"'"))

load_environment()
try:
    from api.index import handler as ApiHandler
except ImportError:
    ApiHandler = None

class AppHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(DIST), **kwargs)

    def api_unavailable(self):
        body = json.dumps({"success": False, "error": "Para contas e IA, instale requirements.txt e configure .env. O modo neste dispositivo funciona sem esses serviços."}, ensure_ascii=False).encode()
        self.send_response(503)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if urlsplit(self.path).path.startswith("/api/"):
            self.api_unavailable()
        else:
            super().do_GET()

    def do_POST(self):
        self.api_unavailable()

def route(request, address, server):
    # Choose one handler before BaseHTTPRequestHandler consumes the socket.
    first_line = request.recv(4096, __import__('socket').MSG_PEEK).split(b"\r\n", 1)[0]
    target = first_line.split(b" ")[1:2]
    is_api = bool(target and target[0].startswith(b"/api/"))
    (ApiHandler if is_api and ApiHandler else AppHandler)(request, address, server)

def main():
    parser = argparse.ArgumentParser(description="INSS — Técnico do Seguro Social")
    parser.add_argument("--port", type=int, default=8080)
    parser.add_argument("--no-browser", action="store_true")
    args = parser.parse_args()
    if not (DIST / "index.html").exists():
        raise SystemExit("A pasta dist não foi encontrada. Execute npm ci e npm run build.")
    server = ThreadingHTTPServer(("127.0.0.1", args.port), route)
    url = f"http://127.0.0.1:{args.port}"
    print(f"INSS pronto em {url}\nUse 'Começar neste dispositivo'. Para encerrar: Ctrl+C.", flush=True)
    if not args.no_browser:
        threading.Timer(0.5, lambda: webbrowser.open(url)).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()

if __name__ == "__main__":
    main()
