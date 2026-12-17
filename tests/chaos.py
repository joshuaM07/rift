"""Step the real solo game into the first titan and anomaly on both maps."""
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROME","/usr/bin/chromium"),args=["--no-sandbox"])
    for i in [0,1]:
        p=browser.new_page(viewport={"width":844,"height":390} if i else {"width":1280,"height":720},has_touch=bool(i),is_mobile=bool(i),service_workers="block")
        errors=[]
        p.on("pageerror",lambda e:errors.append(str(e)))
        p.add_init_script("""const schedule=window.setInterval;window.setInterval=(fn,ms,...args)=>{
          if(ms===50){window.stepMatch=fn;return 0}
          return schedule(fn,ms,...args)
        }""")
        p.goto(os.getenv("URL","http://127.0.0.1:8787/"))
        p.select_option("#helm",index=i+1)
        p.select_option("#soloarena",index=i)
        p.select_option("#chaos",index=3)
        p.select_option("#solobots",index=0)
        p.screenshot(path=f"/tmp/lobby{i}.png")
        p.click("#solo")
        p.evaluate("for(let i=0;i<285;i++)stepMatch()")
        p.wait_for_timeout(500)
        p.screenshot(path=f"/tmp/titan{i}.png")
        p.evaluate("for(let i=0;i<305;i++)stepMatch()")
        p.wait_for_timeout(200)
        p.screenshot(path=f"/tmp/storm{i}.png")
        assert not errors,errors
        p.reload()
        assert p.locator('#helm').evaluate('e=>e.selectedIndex')==i+1
        p.close()
