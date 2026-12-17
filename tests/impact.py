"""Exercise the production renderer with known impact messages in a private test tab."""
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv("CHROME","/usr/bin/chromium"),args=["--no-sandbox"])
    errors=[]
    p=b.new_page(viewport={"width":1152,"height":648},service_workers="block")
    p.on("pageerror",lambda e:errors.append(str(e)))
    p.set_default_timeout(10000)
    p.add_init_script("""window.WebSocket=class extends WebSocket{
      set onmessage(callback){
        window.deliver=m=>callback({data:JSON.stringify(m)});
        super.onmessage=e=>{
          const m=JSON.parse(e.data);
          if(m.full && m.phase===1) window.base=m;
          if(!window.isolated) callback(e);
        }
      }
    };
    const original=CanvasRenderingContext2D.prototype.fillText;
    window.labels=[];
    CanvasRenderingContext2D.prototype.fillText=function(...a){
      if(labels.length>500)labels.splice(0,200);
      labels.push(a[0]);return original.apply(this,a)
    }""")
    p.goto("http://127.0.0.1:8787/")
    p.screenshot(path='/tmp/home25.png')
    p.click("#create")
    p.click("#start")
    p.wait_for_function("!!window.base")
    for kind,title in [('head','HEADSHOT'),('blast','SUPERNOVA'),('coil','OVERLOADED'),('void','LOST TO THE VOID')]:
        p.evaluate("""kind=>{
          window.isolated=true;labels.length=0;
          const m=structuredClone(base),v=m.ps[0];
          Object.assign(v,{x:4700,y:405,safe:0,h:12});
          deliver(m);delete m.full;
          for(let i=0;i<10;i++){v.x+=2;m.t++;deliver(m)}
          const impact={kind,x:v.x-11,y:v.y-14,owner:2};
          if(kind==="head")Object.assign(impact,{g:3,fromX:4300,fromY:370});
          if(kind==="blast")Object.assign(impact,{g:4,radius:226});
          if(kind==="coil")impact.radius=205;
          v.dead=42;v.h=0;
          m.events=[["ko",v.x,v.y,"Rival",v.name,2,v.id,1,impact]];
          deliver(m);
        }""",kind)
        p.wait_for_function("title=>labels.includes(title)",arg=title)
        p.wait_for_timeout(825 if kind=="head" else 1030)
        p.screenshot(path=f"/tmp/ko-{kind}.png")
        p.keyboard.press("Space")
        p.evaluate("labels.length=0")
        p.wait_for_function("labels.some(s=>String(s).includes('Back in'))")
    assert not errors,errors
    print('Four impact replays and manual skip passed')
    p.evaluate("""()=>{
      const m=structuredClone(base);delete m.full;
      m.phase=2;m.ps[0].dead=10;deliver(m);labels.length=0
    }""")
    p.click("#review")
    p.wait_for_function("labels.includes('LOST TO THE VOID')")
    p.mouse.click(510,310)
    p.wait_for_selector("#review")
    print("End of round highlight passed")
