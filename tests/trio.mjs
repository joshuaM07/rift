import { expand } from "../wire.ts";
import WS from "ws";
import assert from "node:assert/strict";
import { setTimeout as wait } from "node:timers/promises";
const origin = process.env.URL || "http://127.0.0.1:8787";
const url =
  origin.replace("http", "ws") +
  "/r/" +
  crypto.randomUUID().replaceAll("-", "").slice(0, 10).toUpperCase();
let bytes = 0,
  frames = 0;
function connect(c, token) {
  const w = new WS(url, { origin });
  w.frames = new Map();
  w.bytes = 0;
  w.post = (m) => w.send(JSON.stringify({ ...m, version: 6 }));
  w.on("open", () =>
    w.post({ type: "join", name: "Bot", pet:c, power: c+4, kit:c+1, helm:c+1, c, token, tactical:true, compact: c !== 0, tracks:c===1 }),
  );
  w.on("message", (data) => {
    bytes += data.length;
    frames++;
    const m = JSON.parse(data);
    if (m.order) w.order = m.order;
    if (m.pong) w.pong = m.pong;
    if (m.token) Object.assign(w, { pilot: m.id, token: m.token });
    if (m.ps) {
      w.state = expand(w.state, m);
      if (m.phase === 1 && !m.full) {
        w.frames.set(m.t, w.state);
        w.bytes += data.length;
      }
    }
  });
  return w;
}
const peers = [0, 1, 2].map(c => connect(c));
await wait(1200);
peers.find(w => w.pilot === w.state?.host).post({type:"start", chaos:Number(process.env.CHAOS||0), bots:3, mode: Number(process.env.MODE || 0)});
let n = 0;
function input(w) {
  if (w.readyState === 1)
    w.post({type:"input", n:++n, a:1.4, d:Math.sin(n/50), j:n%45<12, f:true, e:false, q:n%127===0, useKit:n%71===0, melee:n%43===0});
}
const pump = setInterval(() => peers.forEach(input), 50);
await wait(3500);
const [a,b,c] = peers;
if (process.env.MODE === "5") {
  const side = w => a.state.ps.find(p=>p.id===w.pilot).team;
  const pair = peers.filter(w=>peers.some(o=>o!==w && side(w)===side(o)));
  pair[0].post({type:"rally",x:800,y:900});
  pair[1].post({type:"probe",stamp:77});
  await wait(500);
  assert.equal(pair[1].pong,77);
  assert.equal(pair[1].order.x,800);
  assert(!peers.find(w=>!pair.includes(w)).order);
}
for (let i=0; i<55; i++) input(b);
await wait(800);
assert.equal(b.readyState, 1);
b.post({type:"sync"});
await wait(500);
c.terminate();
await wait(250);
peers[2] = connect(2, c.token);
await wait(Number(process.env.FIGHT_MS || 3500));
clearInterval(pump);
assert.equal(peers[2].pilot, c.pilot);
assert(b.bytes < a.bytes * 0.8);
if (process.env.MODE === "5") {
  assert.equal(b.state.bases.length,2);
  assert.equal(b.state.ps.filter(p=>p.team===0).length,3);
  assert.equal(b.state.ps.filter(p=>p.team===1).length,3);
}
if (process.env.MODE === "4") assert(b.state.mode === 4 && b.state.core?.exit);
assert.equal(b.state.ps.filter(p=>p.bot).length, 3);
assert.equal(b.state.ps.filter(p=>p.online).length, 6);
assert(b.frames.size > 130);
if(process.env.CHAOS==="3" && Number(process.env.FIGHT_MS)>=30000){
  const states=[...b.frames.values()];
  const overlap=states.some(m=>m.titan && m.storm);
  const killed=states.some(m=>m.events?.some(e=>e[0]==="slain"));
  console.log({overlap,killed});
  assert(states.some(m=>m.titan) && states.some(m=>m.storm));
  assert(overlap || killed,"Titan vanished without a defeat event");
}
for (const peer of [b,c,peers[2]]) {
  let matched = 0;
  for (const [tick,m] of peer.frames) {
    const ref = a.frames.get(tick);
    if (!ref || !tick || m.ps.some(p=>!p.online) || ref.ps.some(p=>!p.online)) continue;
    assert.deepEqual(m, ref);
    matched++;
  }
  assert(matched > 40);
}
console.log("trio passed", b.frames.size, "ticks", Math.round(100*b.bytes/a.bytes)+"% of full payload");
peers.forEach(w=>w.close());
