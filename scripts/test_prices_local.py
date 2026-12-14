# -*- coding: utf-8 -*-
# Local test for fetch_prices.py WITHOUT pushing to GitHub.
# Run from repo root:  python scripts/test_prices_local.py
# Pure ASCII on purpose.
import json, os, subprocess, sys, threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

BASE = Path(__file__).resolve().parent.parent

class MockHandler(BaseHTTPRequestHandler):
    def do_GET(self):
        # Real Naver returns Korean text in CP949, not UTF-8.
        # Include a Korean name so a UTF-8-only decoder would fail here.
        name_kr = "SK" + chr(54616) + chr(51060) + chr(45709) + chr(49828)
        payload = {"result": {"areas": [{"datas": [{"nv": "512000", "cv": "12000", "cr": "2.4", "nm": name_kr}]}]}}
        body = json.dumps(payload, ensure_ascii=False).encode("cp949")
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)
    def log_message(self, *args):
        pass

def main():
    out_path = BASE / "public" / "prices.json"
    backup = None
    if out_path.exists():
        backup = out_path.read_bytes()
    server = ThreadingHTTPServer(("127.0.0.1", 8765), MockHandler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        env = dict(os.environ, TPULSE_NAVER_BASE="http://127.0.0.1:8765/mock")
        r = subprocess.run([sys.executable, "scripts/fetch_prices.py"], cwd=str(BASE), env=env, capture_output=True, text=True, timeout=60)
        print(r.stdout)
        print(r.stderr)
        assert r.returncode == 0, f"fetch_prices.py failed (exit {r.returncode})"
        data = json.loads(out_path.read_text(encoding="utf-8"))
        stocks = json.loads((BASE / "data" / "stocks.json").read_text(encoding="utf-8"))
        assert data["prices"], "prices is empty - script must not write empty prices"
        assert len(data["prices"]) == len(stocks), f"expected {len(stocks)} prices, got {len(data['prices'])}"
        assert all(p.get("currentPrice") == 512000 for p in data["prices"]), "mock price not applied"
        print(f"LOCAL TEST PASS: {len(data['prices'])}/{len(stocks)} prices from mock server")
        return 0
    finally:
        server.shutdown()
        if backup is None:
            if out_path.exists():
                out_path.unlink()
        else:
            out_path.write_bytes(backup)

if __name__ == "__main__":
    sys.exit(main())
