import os
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv("CHROME","/usr/bin/chromium"),args=["--no-sandbox"])
    for mobile in [False,True]:
        p=browser.new_page(viewport={"width":844,"height":390} if mobile else {"width":1280,"height":720},is_mobile=mobile,has_touch=mobile,service_workers="block")
        errors=[]
        p.on("pageerror",lambda e:errors.append(str(e)))
        p.set_default_timeout(6000)
        p.goto(os.getenv("URL","http://127.0.0.1:8787/"))
        p.evaluate("localStorage.setItem('rift-record',JSON.stringify({games:10,kos:30,best:7,wins:4}))")
        p.reload()
        p.screenshot(path=f"/tmp/home{mobile}.png")
        p.click("#record")
        p.click("button:has-text('Solar')")
        assert p.evaluate("JSON.parse(localStorage['rift-record']).trail")==1
        p.screenshot(path=f"/tmp/profile{mobile}.png")
        p.keyboard.press("Escape")
        p.select_option("#solomode",index=3)
        p.select_option("#soloarena",index=1)
        p.select_option("#solobots",index=4)
        p.click("#solo")
        p.wait_for_timeout(400)
        p.keyboard.down("d")
        p.keyboard.down("w")
        p.wait_for_timeout(1300)
        assert p.locator("canvas").first.get_attribute("data-arena")=="1"
        p.screenshot(path=f"/tmp/rush{mobile}.png")
        assert not errors,errors
        p.close()
