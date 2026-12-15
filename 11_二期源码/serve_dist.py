#!/usr/bin/env python3
"""生产包静态服务（gzip + 缓存）+ /prod-api 反代到 8080"""
import os, gzip, mimetypes, urllib.request, urllib.error
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)),
                    "apps/SXDataTradeWebsite/SXDataTradeWebsite")
BACKEND = "http://127.0.0.1:8080"
PORT = int(os.environ.get("DIST_PORT", "8000"))
GZIP_TYPES = {'.js', '.css', '.html', '.json', '.svg', '.txt'}

class H(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def log_message(self, *a):
        pass

    def _proxy(self):
        p = self.path
        for pre in ('/prod-api', '/dev-api'):
            if p.startswith(pre):
                p = p[len(pre):] or '/'
                break
        url = BACKEND + p
        n = int(self.headers.get('Content-Length') or 0)
        body = self.rfile.read(n) if n else None
        req = urllib.request.Request(url, data=body, method=self.command)
        # 透传全部请求头（clientid / X-Space-Id / encrypt-key 等自定义头必须保留）
        SKIP_REQ = {"host", "content-length", "connection", "keep-alive",
                    "proxy-authenticate", "proxy-authorization", "te",
                    "trailers", "transfer-encoding", "upgrade", "accept-encoding"}
        for k, v in self.headers.items():
            if k.lower() not in SKIP_REQ:
                req.add_header(k, v)
        HOP = {"connection","keep-alive","proxy-authenticate","proxy-authorization",
               "te","trailers","transfer-encoding","upgrade"}
        is_stream = ('/sse' in p) or ('text/event-stream' in (self.headers.get('Accept') or ''))
        try:
            with urllib.request.urlopen(req, timeout=600 if is_stream else 60) as r:
                if is_stream:
                    self.send_response(r.status)
                    for k, v in r.headers.items():
                        if k.lower() not in HOP:
                            self.send_header(k, v)
                    self.send_header('Cache-Control', 'no-cache')
                    self.send_header('X-Accel-Buffering', 'no')
                    self.end_headers()
                    try:
                        while True:
                            chunk = r.read(512)
                            if not chunk:
                                break
                            self.wfile.write(chunk); self.wfile.flush()
                    except Exception:
                        pass
                    return
                data = r.read(); self.send_response(r.status)
                for k, v in r.headers.items():
                    if k.lower() not in HOP:
                        self.send_header(k, v)
                self.end_headers(); self.wfile.write(data)
        except urllib.error.HTTPError as e:
            d = e.read(); self.send_response(e.code)
            HOP = {"connection","keep-alive","proxy-authenticate","proxy-authorization",
                   "te","trailers","transfer-encoding","upgrade"}
            for k, v in e.headers.items():
                if k.lower() not in HOP:
                    self.send_header(k, v)
            self.send_header('Content-Length', str(len(d)))
            self.end_headers(); self.wfile.write(d)
        except Exception:
            self.send_response(502); self.end_headers()

    def do_GET(self):
        if self.path.startswith(('/prod-api/', '/dev-api/')):
            return self._proxy()
        path = self.path.split('?')[0]
        fp = os.path.join(ROOT, path.lstrip('/'))
        if path == '/' or os.path.isdir(fp) or not os.path.isfile(fp):
            fp = os.path.join(ROOT, 'index.html')          # 根路径 + SPA fallback
        if not os.path.isfile(fp):
            self.send_error(404); return

        ext = os.path.splitext(fp)[1].lower()
        try:
            data = open(fp, 'rb').read()
        except Exception:
            self.send_error(500); return

        ctype = mimetypes.guess_type(fp)[0] or 'application/octet-stream'
        accept_gz = 'gzip' in (self.headers.get('Accept-Encoding') or '')
        use_gz = accept_gz and ext in GZIP_TYPES and len(data) > 1024
        if use_gz:
            data = gzip.compress(data, 6)

        self.send_response(200)
        self.send_header('Content-Type', ctype)
        if use_gz:
            self.send_header('Content-Encoding', 'gzip')
            self.send_header('Vary', 'Accept-Encoding')
        self.send_header('Content-Length', str(len(data)))
        # 带 hash 的资源长缓存，index.html 不缓存
        if '/assets/' in path:
            self.send_header('Cache-Control', 'public, max-age=31536000, immutable')
        else:
            self.send_header('Cache-Control', 'no-cache')
        self.end_headers()
        self.wfile.write(data)

    def do_HEAD(self): self.do_GET()
    def do_POST(self):   return self._proxy()
    def do_PUT(self):    return self._proxy()
    def do_DELETE(self): return self._proxy()

if __name__ == '__main__':
    os.chdir(ROOT)
    print(f"serving {ROOT} :{PORT} gzip=on proxy→{BACKEND}")
    ThreadingHTTPServer(('0.0.0.0', PORT), H).serve_forever()
