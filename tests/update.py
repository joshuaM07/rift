"""Serve two worker revisions on loopback, verify opt-in update and offline persistence."""
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*args,**kwargs):
        super().__init__(*args,directory="dist",**kwargs)
    def log_message(self,*args): pass
    def do_GET(self):
        if self.path!="/sw.js": return super().do_GET()
        self.send_response(200)
        self.send_header("Content-Type","text/javascript")
        self.end_headers()
        self.wfile.write(Path("dist/sw.js").read_bytes().replace(b'rift-v',revision))
revision=b"rift-v"
server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv("CHROME","/usr/bin/chromium"),args=["--no-sandbox"])
    p=b.new_page(viewport={"width":844,"height":390},is_mobile=True,has_touch=True)
    p.set_default_timeout(12500)
    p.goto(f"http://127.0.0.1:{server.server_port}/")
    p.evaluate("navigator.serviceWorker.ready.then(()=>true)")
    p.reload()
    p.evaluate("localStorage.setItem('test-progress','kept')")
    assert p.locator("#upgrade").is_hidden()
    revision=b"rift-vtest"
    p.evaluate("navigator.serviceWorker.ready.then(r=>r.update()).then(()=>true)")
    p.wait_for_selector("#upgrade")
    with p.expect_navigation():p.tap("#upgrade")
    p.context.set_offline(True)
    p.reload()
    assert p.evaluate("localStorage.getItem('test-progress')")== "kept"
    assert p.evaluate("getComputedStyle(document.getElementById('queue')).backgroundImage.includes('gradient')")
    assert p.locator("#upgrade").is_hidden()
    print("Upgrade notification, restart, offline CSS and saved storage passed")
server.shutdown()
