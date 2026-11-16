"""Local preview server for site/ on port 8765.

The Cloudflare workers only answer browsers on http://localhost / 127.0.0.1 /
192.168.x.x / 10.x.x.x at port 8765, so preview on this port. Also resolves
clean URLs (/valorant/crosshairs -> crosshairs.html) like Netlify does.

    python _tools/serve.py
"""
import http.server
import os
import socket
import socketserver

PORT = 8765
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "site")


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def send_head(self):
        path = self.translate_path(self.path)
        if not os.path.exists(path) and os.path.exists(path + ".html"):
            self.path = self.path.split("?", 1)[0].split("#", 1)[0] + ".html"
        return super().send_head()

    def log_message(self, *args):
        pass  # quiet: no per-request lines (a closed console / pipe can't take the server down)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


def lan_ip():
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(("10.255.255.255", 1))
        return s.getsockname()[0]
    except OSError:
        return "127.0.0.1"
    finally:
        s.close()


class Server(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True


if __name__ == "__main__":
    with Server(("0.0.0.0", PORT), Handler) as httpd:
        print(f"Serving site/ at http://localhost:{PORT}/  and  http://{lan_ip()}:{PORT}/", flush=True)
        httpd.serve_forever()
