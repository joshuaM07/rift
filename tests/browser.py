from playwright.sync_api import sync_playwright
import os
errors=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME','/usr/bin/chromium'),args=['--no-sandbox'])
 a,c=[b.new_page(viewport={'width':1000,'height':550}) for _ in range(2)]
 for p in (a,c):
  p.set_default_timeout(30000)
  p.on('pageerror',lambda e:errors.append(str(e)))
 a.goto(os.getenv('URL','http://127.0.0.1:8787/'))
 a.click('#create')
 a.wait_for_selector('#start')
 c.goto(a.url)
 c.click('#join')
 c.wait_for_selector('#start')
 a.click('#start')
 a.wait_for_timeout(500)
 a.keyboard.press('e')
 a.wait_for_timeout(200)
 a.mouse.click(150,510,delay=200)
 a.wait_for_timeout(600)
 for p in (a,c):
  print(p.locator('canvas').get_attribute('data-rev'),p.inner_text('#msg'))
  assert int(p.locator('canvas').get_attribute('data-rev'))>0
 a.screenshot(path='/tmp/play.png')
 assert not errors, errors
