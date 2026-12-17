import WS from "ws";
import {expand} from "../wire.ts";
import assert from "node:assert/strict";
import {setTimeout as wait} from "node:timers/promises";
const origin="http://127.0.0.1:8787",clients=[];
async function connect(i,token){
 const w=new WS("ws://127.0.0.1:8787/r/MAURITIUS1",{origin});
 w.post=m=>w.send(JSON.stringify({...m,version:6}));
 w.frames=w.bytes=0;
 w.on("open",()=>w.post({type:"join",name:"Island "+i,pet:i%8,c:i%8,power:0,light:true,token,watch:i>=12}));
 w.on("message",raw=>{
   const m=JSON.parse(raw);
   if(m.token){w.id=m.id;w.token=m.token}
   if(!m.ps)return;
   if(m.full)w.rev=m.full.length;
   w.state=expand(w.state,m);w.frames++;w.bytes+=raw.length;
   const s=w.state;
   for(const [rev] of s.ops||[])if(rev>w.rev){assert.equal(rev,w.rev+1);w.rev++}
   assert.equal(w.rev,s.rev);
   assert.equal(s.mode,10);
   assert.equal(s.ps.length+s.hunt.gaps.length,8);
   assert.equal(new Set(s.ps.map(o=>o.id)).size,s.ps.length);
   assert.ok(s.ps.every(o=>Number.isFinite(o.x)&&o.name));
   assert.ok(s.shots.every(o=>Number.isFinite(o.v)));
 });
 for(let n=0;n<100&&!w.state;n++)await wait(30);
 assert.ok(w.state);return w
}
for(let i=0;i<24;i++)clients.push(await connect(i));
await wait(300);
const [a,b]=clients;
assert.deepEqual(a.state.hunt.queue,clients.slice(8,12).map(w=>w.id));
assert.equal(a.state.ps.filter(p=>p.bot).length,0);
const id=b.id;b.terminate();await wait(250);clients[1]=await connect(1,b.token);assert.equal(clients[1].id,id);
a.post({type:"line",play:false});
const start=a.state.t;
const interval=setInterval(()=>{
 for(const w of clients)if(w.state.ps.some(p=>p.id===w.id))w.post({type:"input",d:0,a:0,n:w.frames,f:false,j:false,q:false,e:false});
},60);
await wait(16600);clearInterval(interval);
for(const w of clients)assert.equal(w.readyState,1);
assert.ok(a.state.t-start>=300);assert.ok(!a.state.hunt.queue.includes(a.id));
assert.ok(!a.state.hunt.queue.includes(clients[8].id)||a.state.hunt.queue.indexOf(clients[8].id)>0);
console.log("24 clients • tick",a.state.t,"queue",a.state.hunt.queue,"watch frames",clients[15].frames,"active frames",clients[1].frames);
clients.forEach(w=>w.close());
