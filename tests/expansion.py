import os
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROME","/usr/bin/chromium"),args=["--no-sandbox"])
    for i in [2,3,4,5]:
        p=browser.new_page(viewport={"width":844,"height":390} if i%2 else {"width":1280,"height":720},has_touch=bool(i%2),is_mobile=bool(i%2),service_workers="block")
        errors=[]
        p.on("pageerror",lambda e:errors.append(str(e)))
        p.add_init_script("""const schedule=window.setInterval;window.setInterval=(fn,ms,...args)=>{
          if(ms===50){window.stepMatch=fn;return 0}
          return schedule(fn,ms,...args)
        }""")
        p.goto(os.getenv("URL","http://127.0.0.1:8787/"))
        p.select_option("#soloarena",index=min(i,4))
        p.select_option("#solomode",index=i+4)
        p.select_option("#solobots",index=3)
        p.click("#solo",timeout=5000)
        p.evaluate("for(let i=0;i<65;i++)stepMatch()")
        p.wait_for_timeout(450)
        p.screenshot(path=f"/tmp/map{i}.png")
        assert not errors,errors[:2]
        assert p.locator('canvas').first.get_attribute('data-arena')==str(min(i,4))
        p.close()
        print("pass",i)
