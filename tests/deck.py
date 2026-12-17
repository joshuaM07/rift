"""Check the installed deck, tap controls, power and gadget settings."""
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv("CHROME","/usr/bin/chromium"),args=["--no-sandbox"])
    errors=[]
    for w,h in [(1366,768),(844,390),(390,844),(667,375)]:
        touch=w<1000
        p=b.new_page(viewport=dict(width=w,height=h),is_mobile=touch,has_touch=touch)
        p.on("pageerror",lambda e:errors.append(str(e)))
        p.goto(os.getenv("URL","http://127.0.0.1:8787/"))
        p.set_default_timeout(9000)
        assert p.evaluate("""['queue','create','join','solo','gadget','record'].every(id=>{
          let el=document.getElementById(id),r=el.getBoundingClientRect();
          return r.width>40 && r.height>20 && el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
        })"""), w
        p.evaluate("navigator.serviceWorker.ready.then(()=>true)")
        p.select_option("#power",index=6)
        p.select_option("#gadget",index=1)
        p.select_option("#solobots",index=0)
        p.reload()
        assert p.locator("#power").evaluate("e=>e.selectedIndex") == 6
        assert p.locator("#gadget").evaluate("e=>e.selectedIndex") == 1
        p.click("#solo")
        p.wait_for_timeout(300)
        if w==844:
            for index in [3,6,7]:
                r=p.locator('#pads i').nth(index).bounding_box()
                p.touchscreen.tap(r['x']+27,r['y']+27)
            p.wait_for_timeout(180)
            p.screenshot(path='/tmp/gear26.png')
            assert p.locator('#pads i').nth(6).inner_text()!='GEAR'
            assert p.locator('#pads i').nth(3).inner_text()!='POWER'
        if w==1366:
            p.keyboard.press('r')
            p.keyboard.press('q')
            p.keyboard.press('x')
            p.wait_for_timeout(300)
        p.close()
    assert not errors,errors
    print("Four deck layouts, loadout, gadget, melee and time field passed")
