"""Smoke-test Core Siege on both maps, including the expanded route."""
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROME","/usr/bin/chromium"),args=["--no-sandbox"])
    for arena in [0,1]:
        p = browser.new_page(viewport={"width":1100,"height":640}, service_workers="block")
        errors = []
        p.on("pageerror", lambda e:errors.append(str(e)))
        p.goto(os.getenv("URL","http://127.0.0.1:8787/"))
        p.select_option("#soloarena",index=arena)
        p.select_option("#solomode",label="Core Siege")
        p.select_option("#solobots",index=3)
        p.click("#solo")
        p.wait_for_timeout(500)
        p.screenshot(path=f"/tmp/siege{arena}.png")
        p.keyboard.down("Tab")
        assert "Wardens" in p.inner_text("#board")
        p.locator("#board canvas").dispatch_event("pointerdown",{"clientX":550,"clientY":350})
        p.wait_for_timeout(300)
        assert "FPS" in p.inner_text("#board")
        assert "Rally" in p.inner_text("#msg")
        p.screenshot(path=f"/tmp/route{arena}.png")
        assert not errors,errors
        p.close()
