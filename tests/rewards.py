"""Complete a solo match using the normal simulation, then reload the career."""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROME","/usr/bin/chromium"),args=["--no-sandbox"])
    p = browser.new_page(viewport={"width":1280,"height":720},service_workers="block")
    errors = []
    p.on("pageerror",lambda e:errors.append(str(e)))
    p.add_init_script("""const schedule=window.setInterval;
      window.setInterval=(fn,ms,...args)=>{
        if(ms===50){window.stepMatch=fn;return 0}
        return schedule(fn,ms,...args)
      }""")
    p.goto(os.getenv("URL","http://127.0.0.1:8787/"))
    p.select_option("#solobots",index=3)
    p.click("#solo")
    p.evaluate("for(let i=0;i<4250;i++)stepMatch()")
    saved=p.evaluate("JSON.parse(localStorage['rift-record'])")
    assert saved["games"]==1 and len(saved["contracts"])==3
    assert str(saved["xp"])+" XP" in p.inner_text("#list")
    p.reload()
    assert saved==p.evaluate("JSON.parse(localStorage['rift-record'])")
    p.click("#record")
    assert p.locator("#career progress").count()==4
    p.locator("#career").screenshot(path="/tmp/contracts.png")
    assert not errors, errors
    print("Saved",saved["xp"],"XP once. Three contracts restored.")
