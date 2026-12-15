import os
from playwright.sync_api import sync_playwright
errors=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME','/usr/bin/chromium'),args=['--no-sandbox'])
 p=b.new_page(viewport={'width':844,'height':390},is_mobile=True,has_touch=True)
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(os.getenv('URL','http://127.0.0.1:8787/'))
 p.evaluate('navigator.serviceWorker.ready.then(()=>true)')
 p.context.set_offline(True)
 p.reload()
 p.screenshot(path='/tmp/lobby.png')
 p.tap('#solo')
 p.wait_for_timeout(400)
 c=p.context.new_cdp_session(p)
 def fingers(t,*pts):
  c.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(pts)]})
 fingers('touchStart',(70,325),(770,326))
 fingers('touchMove',(108,287),(808,331))
 p.wait_for_timeout(600)
 p.screenshot(path='/tmp/mobile.png')
 fingers('touchEnd')
 print(p.evaluate('''async()=>{let a=[],start=performance.now();for(let i=0;i<45;i++){await new Promise(requestAnimationFrame);let t=performance.now();a.push(t-start);start=t}return a.sort((a,b)=>a-b)[22]}'''))
 assert not errors, errors
