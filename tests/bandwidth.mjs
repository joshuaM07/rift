// Compare both encoders against identical frames, including projectile churn.
import {Game,player,idle} from "../game.ts";
import {Encoder,expand} from "../wire.ts";
import assert from "node:assert/strict";
const g=new Game(),legacy=new Encoder(),tracked=new Encoder(true);
g.mode=5;
g.ps=Array.from({length:15},(_,i)=>player(i+1,"Pilot",i%8,i%3));
g.start(0,1,3);
let prev=0,oldBytes=0,newBytes=0,base;
for(let n=1;n<=2000 && g.phase===1;n++){
  g.ps.forEach((p,i)=>g.inputs.set(p.id,{...idle,n,d:Math.cos(n/37+i),
    a:Math.sin(n/28+i)*3,j:(n+i)%43<13,f:true,q:n%211===0}));
  g.step();
  const frame={...g.state(),events:g.events,ops:g.edits.slice(prev)};
  const message=tracked.encode(frame);
  oldBytes+=Buffer.byteLength(legacy.encode(frame));
  newBytes+=Buffer.byteLength(message);
  base=expand(base,JSON.parse(message));
  assert.deepEqual(base.shots,JSON.parse(JSON.stringify(frame.shots)));
  g.events=[];prev=g.edits.length;
}
assert(newBytes<oldBytes);
console.log({ticks:g.t,oldBytes,newBytes,reduction:1-newBytes/oldBytes});
