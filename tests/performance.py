"""Repeatable rendering smoke test. Use the same host and viewport for comparisons."""
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv("CHROME","/usr/bin/chromium"),args=["--no-sandbox"])
    p=b.new_page(viewport=dict(width=1280,height=720),service_workers="block")
    errors=[]
    p.on("pageerror",lambda e:errors.append(str(e)))
    p.goto("http://127.0.0.1:8787/")
    p.select_option("#solobots",index=3)
    p.select_option("#chaos",index=3)
    p.click("#solo")
    p.mouse.move(940,310)
    p.mouse.down()
    p.keyboard.down("d")
    p.wait_for_timeout(1800)
    print(p.evaluate("""async()=> {
      const frames=[],tiers=new Set(),start=performance.now();
      let prev=await new Promise(requestAnimationFrame);
      while(performance.now()-start<13000){
        const t=await new Promise(requestAnimationFrame);
        frames.push(t-prev);prev=t;tiers.add(document.querySelector('canvas').dataset.quality||'default')
      }
      frames.sort((a,b)=>a-b);
      return {fps:Math.round(1000*frames.length/(prev-start)),p95:frames[Math.floor(frames.length*.95)],tiers:[...tiers],heap:performance.memory?.usedJSHeapSize}
    }"""))
    p.screenshot(path="/tmp/render.png")
    assert not errors,errors
