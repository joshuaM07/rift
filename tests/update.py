"""Run with CHROME set. PREVIOUS_DIST optionally supplies an actual older build."""
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,re
root=Path("dist")
build=int(re.search(r'data-build="(\d+)"',(root/'index.html').read_text())[1])
old=os.getenv('PREVIOUS_DIST')
revision=build-1 if old else build
class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*args,**kwargs):
        super().__init__(*args,directory=old if revision<build else "dist",**kwargs)
    def log_message(self,*args): pass
    def end_headers(self):
        self.send_header('Cache-Control','no-store')
        super().end_headers()
    def do_GET(self):
        path=self.path.split('?')[0]
        if revision<=build or path not in ('/','/sw.js'):return super().do_GET()
        self.send_response(200)
        self.send_header("Content-Type","text/javascript" if path=='/sw.js' else "text/html")
        self.end_headers()
        source=(root/('sw.js' if path=='/sw.js' else 'index.html')).read_text()
        self.wfile.write(source.replace(f'rift-v{build}',f'rift-v{revision}').replace(f'data-build="{build}"',f'data-build="{revision}"').encode())
server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv("CHROME","/usr/bin/chromium"),args=["--no-sandbox"])
    p=b.new_page(viewport={"width":844,"height":390},is_mobile=True,has_touch=True)
    p.set_default_timeout(15000)
    url=f"http://127.0.0.1:{server.server_port}/"
    p.goto(url)
    p.evaluate("navigator.serviceWorker.ready.then(()=>true)")
    if not old: assert p.locator("#upgrade").is_hidden()
    p.reload()
    p.evaluate("localStorage.setItem('test-progress','kept')")
    if old:
        revision=build
        p.goto(url+"?update=now")
        p.wait_for_selector('#upgrade')
        with p.expect_navigation():p.tap('#upgrade')
        p.goto(url)
    p.wait_for_function("document.querySelector('#release').textContent.includes('Up to date')")
    p.screenshot(path='/tmp/vmenu.png')
    p.tap('#release')
    p.screenshot(path='/tmp/vpanel.png')
    assert f'v{build}' in p.inner_text('#running')
    with p.expect_navigation():p.tap('#reloadBuild')
    p.wait_for_function("document.querySelector('#release').textContent.includes('Up to date')")
    p.tap('#settings')
    revision=build+1
    p.tap('#checkBuild')
    p.wait_for_function("document.querySelector('#reloadBuild').textContent.includes('Apply')")
    with p.expect_navigation():p.tap('#reloadBuild')
    p.wait_for_function("document.querySelector('#release').textContent.includes('Up to date')")
    assert f'v{revision}' in p.inner_text('#release')
    p.context.set_offline(True)
    p.reload()
    p.tap('#settings')
    assert 'Offline' in p.inner_text('#freshness')
    assert p.evaluate("localStorage.getItem('test-progress')")== "kept"
    assert p.evaluate("getComputedStyle(document.getElementById('queue')).backgroundImage.includes('gradient')")
    assert p.locator("#upgrade").is_hidden()
    print("Restart, manual check, apply, offline and saved progress passed")
server.shutdown()
