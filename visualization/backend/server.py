import json
import os
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from threading import Lock

from simulation import simulation

FRONTEND = Path(__file__).resolve().parents[1] / "frontend"
LOCK = Lock()


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(FRONTEND), **kwargs)

    def send_json(self, data, status=200):
        payload = json.dumps(data).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(payload)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(payload)

    def do_GET(self):
        if self.path == "/api/state":
            with LOCK:
                self.send_json(simulation.state())
            return

        if self.path == "/":
            self.path = "/index.html"

        super().do_GET()

    def do_POST(self):
        if self.path not in ("/api/step", "/api/reset"):
            self.send_json({"error": "Unknown endpoint"}, 404)
            return

        with LOCK:
            if self.path == "/api/step":
                simulation.step()
            elif self.path == "/api/reset":
                simulation.reset()

            self.send_json(simulation.state())


if __name__ == "__main__":
    host = "0.0.0.0"
    port = int(os.environ.get("PORT", "8765"))
    server = ThreadingHTTPServer((host, port), Handler)

    print("SUBIT-GLOMA Visual Lab")
    print(f"http://{host}:{port}")
    print("Press Ctrl+C to stop.")

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nServer stopped.")
    finally:
        server.server_close()
