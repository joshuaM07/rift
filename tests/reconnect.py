from playwright.sync_api import sync_playwright
import os
url=os.environ.get('URL','http://127.0.0.1:8787/')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME','/usr/bin/chromium'),args=['--no-sandbox','--ignore-certificate-errors'],proxy={'server':os.environ['HTTPS_PROXY']} if url.startswith('https') else None)
 errors=[]
 a,c=[b.new_page(service_workers='block',viewport={'width':1080,'height':660}) for _ in range(2)]
 for p in [a,c]:
  p.set_default_timeout(45000)
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.add_init_script("""window.ids=[];window.tick=0;
  window.WebSocket=class extends WebSocket{constructor(...args){super(...args);window.sock=this;
  this.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.token)ids.push(m.id);if(m.t)window.tick=m.t})}}""")
 a.goto(url);print(a.inner_text('#release'),flush=True)
 a.click('#create');a.wait_for_selector('#start')
 c.goto(a.url);c.click('#join');c.wait_for_selector('#start')
 a.select_option('#roomarena',index=3);a.select_option('#mode',index=9)
 a.click('#start')
 c.wait_for_function('tick>10')
 c.evaluate('sock.close(4100,"test reconnect")')
 c.wait_for_function('ids.length>1')
 c.wait_for_timeout(1700)
 print(c.evaluate('[ids,tick]'),errors,flush=True)
 assert c.evaluate('ids[0]===ids[1] && tick>30')
 for p in [a,c]:
  assert p.locator('main').is_hidden()
  assert p.locator('canvas').first.get_attribute('data-mode')=='9'
 assert not errors,errors
