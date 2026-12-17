"""Bounded room test. Run with SIZE=6, 10 or 15 and SECONDS_PLAYED=60."""
from playwright.sync_api import sync_playwright
import os
url=os.getenv("URL","http://127.0.0.1:8787/")
count=int(os.getenv("SIZE","6"))
duration=int(os.getenv("SECONDS_PLAYED","60"))
assert 2<=count<=15 and 5<=duration<=210
with sync_playwright() as pw:
    proxy={"server":os.environ["HTTPS_PROXY"]} if url.startswith("https") and os.getenv("HTTPS_PROXY") else None
    b=pw.chromium.launch(executable_path=os.getenv("CHROME","/usr/bin/chromium"),args=["--no-sandbox","--ignore-certificate-errors"],proxy=proxy)
    p=b.new_page(service_workers="block")
    p.goto(url,wait_until="domcontentloaded",timeout=60000)
    result=p.evaluate("""async ([size,duration])=>{
      const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
      const path=location.origin.replace("http","ws")+"/r/"+crypto.randomUUID().replaceAll("-","").slice(0,10).toUpperCase();
      const errors=[], peers=[];
      const post=(w,msg)=>w.readyState===1 && w.send(JSON.stringify({...msg,version:6}));
      for(let i=0;i<size;i++){
        const w=new WebSocket(path);
        peers.push(w);
        Object.assign(w,{bytes:0,gaps:[],tick:0,frames:0});
        w.onopen=()=>post(w,{type:"join",name:"Trial "+i,pet:i%8,power:i%7,kit:i%6,c:i%8,compact:true,tracks:true,light:true,tactical:true});
        w.onclose=e=>errors.push([i,e.code,e.reason]);
        w.onmessage=e=>{
          const m=JSON.parse(e.data);
          if(m.token)w.pilot=m.id;
          if(m.ps)w.host=m.host;
          if(m.phase!==1 || m.full)return;
          if(w.tick && m.t>w.tick) w.gaps.push(performance.now()-w.at);
          w.tick=m.t;w.at=performance.now();w.frames++;w.bytes+=e.data.length;
        };
        await wait(150);
      }
      for(let i=0;i<350 && !errors.length && !peers.every(w=>w.pilot && w.host);i++) await wait(100);
      const host=peers.find(w=>w.pilot && w.pilot===w.host);
      if(!host || !peers.every(w=>w.pilot))return {errors,joined:peers.filter(w=>w.pilot).length};
      post(host,{type:"start",mode:5,bots:0,chaos:3});
      for(let i=0;i<100 && !host.tick;i++) await wait(100);
      let n=0;
      const send=setInterval(()=>{
        n++;
        peers.forEach((w,i)=>post(w,{type:"input",n,d:Math.cos(n/37+i),a:Math.sin(n/28+i)*3,j:(n+i)%43<13,f:true,e:false,q:n%211===0,useKit:(n+i)%87===0,melee:(n+i)%37===0}));
      },50);
      await wait(duration*1000);
      clearInterval(send);
      const gaps=peers.flatMap(w=>w.gaps).sort((a,b)=>a-b);
      const ticks=peers.map(w=>w.tick);
      const result={size,errors,seconds:duration,min:Math.min(...ticks),max:Math.max(...ticks),
        frames:Math.min(...peers.map(w=>w.frames)),p95gap:Math.round(gaps[Math.floor(gaps.length*.95)]),
        KBps:Math.round(peers.reduce((s,w)=>s+w.bytes,0)/size/1000/duration)};
      peers.forEach(w=>w.close());
      return result;
    }""",[count,duration])
    print(result,flush=True)
    assert not result["errors"] and result.get("frames",0)>duration*17 and result["max"]-result["min"]<10
