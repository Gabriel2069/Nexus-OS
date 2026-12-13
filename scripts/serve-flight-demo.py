"""Loopback-only static SPA server for the isolated CI demo build."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
from functools import partial

ROOT = Path("dist/client").resolve()
ROUTES = {"/", "/nex", "/hoje", "/planejamento", "/missoes", "/projetos", "/calendario", "/inbox", "/foco", "/financas", "/life-rpg", "/rotinas", "/estudos", "/insights", "/revisao", "/metas", "/saude", "/conhecimento", "/biblioteca", "/historico", "/tutorial", "/guia"}
class DemoHandler(SimpleHTTPRequestHandler):
    def do_GET(self):
        if urlsplit(self.path).path in ROUTES:
            self.path = "/index.html"
        super().do_GET()
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

if not (ROOT / "index.html").is_file():
    raise SystemExit("Missing demo build")
ThreadingHTTPServer(("127.0.0.1", 5173), partial(DemoHandler, directory=str(ROOT))).serve_forever()
