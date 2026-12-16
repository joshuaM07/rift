#!/usr/bin/env bash
# Run from repository root. Exercise the game renderer without shipping test hooks.
set -eu
scratch=$(mktemp -d)
cleanup(){
  if [ -n "${server:-}" ]; then kill "$server" || true; fi
  rm -rf "$scratch"
}
trap cleanup EXIT
cp *.ts index.html package.json "$scratch"/
ln -sfn "$PWD/node_modules" "$scratch"/node_modules
ln -sfn "$PWD/public" "$scratch"/public
cd "$scratch"
cat >>client.ts <<'JS'
;(window as any).sheet=()=>{
const t=performance.now()
ctx.resetTransform()
ctx.fillStyle="#111630";ctx.fillRect(0,0,1040,570)
for(let i=0;i<6;i++){
 ctx.save()
 ctx.translate(i%3*340+35,87+Math.floor(i/3)*152)
 ctx.scale(4,4);blaster(i,"#45fadd",t,.13);ctx.restore()
 label(guns[i],i%3*340+155,164+Math.floor(i/3)*152,18)
}
for(let i=0;i<3;i++){
 ctx.save();ctx.translate(165+i*340,454);ctx.scale(2.4,2.4)
 if(i===0)riftBurst(.35,0);else mantle({...me!,power:i,buff:1},t)
 ctx.restore()
}
return canvas.toDataURL()
}
;(window as any).portraits=()=>{
 const t=performance.now()
 ctx.resetTransform()
 ctx.fillStyle="#141932";ctx.fillRect(0,0,1040,570)
 for(let i=0;i<3;i++){
  const x=170+i*345
  label(powers[i].toUpperCase(),x,42,21)
  for(let row=0;row<2;row++){
   const key=100+i+row*3
   if(row&&i===0)victories.set(key,t)
   if(row&&i===1)injuries.set(key,t)
   if(row&&i===2)recoil.set(key,t-45)
   const actor={...me!,x:cx,y:cy,id:key,c:[0,3,2][i],name:row?["KO","Hit","Firing"][i]:"Ready",g:row?i+3:i,power:i,h:row&&i===1?18:100,a:0,w:0,v:0,safe:0,buff:0}
   ctx.save();ctx.translate(x-27,207+row*238);ctx.scale(2.65,2.65);ctx.translate(-cx,-cy)
   pilot(actor,t);ctx.restore()
  }
 }
 return canvas.toDataURL()
}
;(window as any).boom=(g:number)=>{
 local!.blast({x:835,y:676,g,id:1})
}
;(window as any).setup=()=>Object.assign(local!.ps[0],{x:520,y:440,w:0,v:0,g:5,slot:5,ammo:1})
JS
node_modules/.bin/vite build >/dev/null
cd dist;python -m http.server 8898 --bind 127.0.0.1 >/dev/null 2>&1 &
server=$!
sleep .4
python - <<'PY'
from playwright.sync_api import sync_playwright
from PIL import Image
import io,base64,os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME','/usr/bin/chromium'),args=['--no-sandbox'])
 p=b.new_page(viewport={'width':1040,'height':570},service_workers='block')
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto('http://127.0.0.1:8898/')
 p.select_option('#solobots',index=0)
 p.click('#solo')
 p.wait_for_timeout(420)
 def snap(func):
  return Image.open(io.BytesIO(base64.b64decode(p.evaluate(func).split(',')[1]))).convert('RGB')
 out=Image.new('RGB',(1040,1140))
 snap('portraits()').save('/tmp/pilots.webp',quality=93)
 out.paste(snap('sheet()'))
 for i,g in enumerate([1,4,5]):
  p.evaluate("setup()")
  p.wait_for_timeout(350)
  p.evaluate(f'boom({g})')
  p.wait_for_timeout(175)
  pic=snap("document.querySelector('canvas').toDataURL()")
  out.paste(pic.resize((520,285)),(520*(i%2),570+285*(i//2)))
 p.wait_for_timeout(900)
 out.paste(snap("document.querySelector('canvas').toDataURL()").resize((520,285)),(520,855))
 out.save('/tmp/fx.webp',quality=92)
 print('Saved /tmp/fx.webp')
 assert not errors,errors[:2]
PY
