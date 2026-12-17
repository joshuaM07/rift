import os
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv("CHROME","/usr/bin/chromium"),args=["--no-sandbox"])
    errors=[]
    a,c=[b.new_page(viewport={"width":844,"height":390},has_touch=True,is_mobile=True,service_workers="block") for _ in range(2)]
    for p in [a,c]:
        p.set_default_timeout(12000)
        p.on("pageerror",lambda e:errors.append(str(e)))
        p.goto("http://127.0.0.1:8787/")
        p.screenshot(path="/tmp/mobile25.png")
        p.click("#classic")
        if p==a:
            p.wait_for_selector("#heading")
            assert p.locator('#start').is_hidden()
            assert 'Waiting' in p.inner_text("#heading")
    for p in [a,c]:
        p.wait_for_selector("main",state="hidden")
        p.wait_for_timeout(450)
        assert p.locator("canvas").first.get_attribute("data-arena") in ["0","1","2","3","4"]
    assert not errors,errors
    print("Public queue started two touch clients")
