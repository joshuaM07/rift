"""Exercise actual controls, solo pause, room reload and match state."""
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME','/usr/bin/chromium'),args=['--no-sandbox'])
 p=b.new_page(viewport={'width':1280,'height':720})
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.set_default_timeout(6500)
 p.goto('http://127.0.0.1:8787')
 p.select_option('#solomode',index=2)
 p.select_option('#solobots',index=7)
 p.click('#solo')
 p.wait_for_timeout(400)
 p.keyboard.down('d')
 p.keyboard.press('Shift')
 p.keyboard.down('w')
 p.wait_for_timeout(500)
 p.keyboard.up('w')
 p.keyboard.up('d')
 assert p.locator('canvas').first.get_attribute('data-arena')=='0'
 p.keyboard.down('Tab')
 assert p.locator('#board tr').count()==9
 assert p.locator('#board canvas').is_visible()
 p.screenshot(path='/tmp/board.jpg')
 p.keyboard.up('Tab')
 p.keyboard.press('Escape')
 assert p.inner_text('#pausetitle')=='Paused'
 p.wait_for_timeout(150)
 assert p.locator('#prefs').is_visible()
 shot=p.locator('canvas').first.evaluate('(el)=>el.toDataURL()')
 p.wait_for_timeout(350)
 assert shot==p.locator('canvas').first.evaluate('(el)=>el.toDataURL()')
 p.keyboard.press('Escape')
 p.wait_for_timeout(280)
 assert shot!=p.locator('canvas').first.evaluate('(el)=>el.toDataURL()')
 p.reload()
 p.click('#create')
 p.wait_for_selector('#start')
 p.select_option('#mode',index=2)
 p.select_option('#roomarena',index=1)
 p.select_option('#roombots',index=2)
 p.click('#start')
 p.wait_for_selector("main",state="hidden")
 p.keyboard.press('e')
 p.wait_for_timeout(220)
 p.mouse.click(320,520,delay=160)
 p.wait_for_function("document.querySelector('canvas').dataset.rev>0")
 p.reload()
 p.wait_for_function("document.querySelector('canvas').dataset.rev>0")
 assert p.locator('canvas').first.get_attribute('data-arena')=='1'
 p.keyboard.down('Tab')
 assert p.locator('#board tr').count()==4
 assert not errors,errors
 print('Crown scoreboard, pause/resume, terrain and pilot after refresh passed')
