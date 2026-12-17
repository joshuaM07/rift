import os
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    url=os.getenv("URL","http://127.0.0.1:8787/")
    b=pw.chromium.launch(executable_path=os.getenv("CHROME","/usr/bin/chromium"),args=["--no-sandbox","--ignore-certificate-errors"],proxy={"server":os.environ["HTTPS_PROXY"]} if url.startswith("https") else None)
    errors=[]
    a,c=[b.new_page(viewport={"width":844,"height":390},is_mobile=True,has_touch=True) for _ in range(2)]
    for p in [a,c]:
        p.on("pageerror",lambda e:errors.append(str(e)))
        p.set_default_timeout(35000)
        p.goto(url,wait_until="domcontentloaded")
        print(p.inner_text("#release"),flush=True)
    a.screenshot(path="/tmp/menu31.png")
    a.tap("#queue")
    a.wait_for_selector("canvas[data-mode='10']")
    c.tap("#watch")
    c.wait_for_selector("#gallery")
    c.wait_for_timeout(800)
    print(c.inner_text("#gallery"),errors[:2],flush=True)
    c.screenshot(path="/tmp/watch31.png")
    a.screenshot(path="/tmp/play31.png")
    c.tap("#plus")
    c.tap("#follow")
    c.wait_for_timeout(900)
    c.screenshot(path="/tmp/follow31.png")
    c.tap("#wide")
    c.tap("#line")
    c.wait_for_selector("#gallery",state="hidden")
    c.tap("#settings")
    c.tap("#standDown")
    c.wait_for_selector("#gallery")
    assert c.inner_text("#line")=="Join queue"
    assert not errors,errors[:3]
    print("Hunt play, spectate, zoom, enter and stand down passed")
