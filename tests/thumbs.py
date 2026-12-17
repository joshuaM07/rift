"""Drive the actual touch event path and verify the inputs sent to the Worker."""
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    url=os.getenv("URL","http://127.0.0.1:8787/")
    b=pw.chromium.launch(executable_path=os.getenv("CHROME","/usr/bin/chromium"),args=["--no-sandbox","--ignore-certificate-errors"],proxy={"server":os.environ["HTTPS_PROXY"]} if url.startswith("https") else None)
    p=b.new_page(viewport={"width":844,"height":390},is_mobile=True,has_touch=True,service_workers="block")
    errors=[]
    p.on("pageerror",lambda e:errors.append(str(e)))
    p.add_init_script("""window.framesSent=[];window.tick=0;
    window.WebSocket=class extends WebSocket{
      constructor(...args){super(...args);this.addEventListener("message",e=>{let m=JSON.parse(e.data);if(m.t)tick=m.t;if(m.titan?.corrupted)window.boss=true;if(m.ps?.[0]?.pet===6)window.hasPet=true})}
      send(s){let m=JSON.parse(s);if(m.type==="input")framesSent.push(m);super.send(s)}
    }""")
    p.goto(url,timeout=60000)
    print(p.inner_text('#release'),flush=True)
    p.select_option('#pet',index=6)
    p.tap('#create')
    p.wait_for_selector('#start')
    p.select_option('#mode',index=5)
    p.select_option('#roombots',index=3)
    p.tap('#start')
    p.wait_for_function('tick>6&&window.hasPet')
    c=p.context.new_cdp_session(p)
    def fingers(t,*pts):
        c.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(pts)]})
    fingers('touchStart',(245,210),(603,195))
    fingers('touchMove',(292,163),(563,182))
    p.wait_for_function('framesSent.some(m=>m.d>.8&&m.j&&m.f&&m.a < -2)')
    p.screenshot(path='/tmp/thumb29.png')
    fingers('touchMove',(535,140),(310,253))
    p.wait_for_function('framesSent.some(m=>m.d>.8&&m.j&&m.f&&m.a>2)')
    fingers('touchEnd')
    p.wait_for_function('!framesSent.at(-1).f&&!framesSent.at(-1).j&&framesSent.at(-1).d===0')
    p.wait_for_function('window.boss',timeout=30000)
    p.screenshot(path='/tmp/boss29.png')
    assert not errors,errors
    print("Crossing, release, pet and corrupted spawn passed at tick",p.evaluate("tick"))
