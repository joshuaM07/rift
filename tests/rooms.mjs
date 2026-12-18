import WS from "ws";
import assert from "node:assert/strict";
import { once } from "node:events";
import { setTimeout as wait } from "node:timers/promises";
const origin = "http://127.0.0.1:8787";
const code = () =>
  crypto.randomUUID().replaceAll("-", "").slice(0, 10).toUpperCase();
async function enter(key, token) {
  const w = new WS(origin.replace("http", "ws") + "/r/" + key, { origin });
  w.post = (m) => w.send(JSON.stringify({ ...m, version: 6 }));
  w.on("message", (data) => {
    const m = JSON.parse(data);
    if (m.token) w.token = m.token;
    if (m.ps) w.state = m;
  });
  await once(w, "open");
  w.post({ type: "join", name: "Pilot", power: 0, c: 0, token });
  return w;
}
const key = code(),
  a = await enter(key);
await wait(200);
const b = await enter(key),
  other = await enter(code());
await wait(300);
assert.equal(a.state.ps.length, 2);
assert.equal(other.state.ps.length, 1);
b.post({ type: "start" });
await wait(100);
assert.equal(a.state.phase, 0);
a.post({ type: "start" });
a.post({
  type: "input",
  n: 1,
  d: 9000,
  f: true,
  j: false,
  a: 0,
  e: true,
  q: false,
});
a.post({ type: "carve", r: 999, x: 400, y: 300 });
await wait(400);
assert.equal(b.state.phase, 1);
assert.equal(other.state.phase, 0);
assert.equal(b.state.rev, 0);
assert.equal(b.state.ps[0].ack, 0);
const ninth = await enter(key, "invalid");
assert.equal((await once(ninth, "close"))[0], 4003);
console.log("Isolation, host authority and invalid input passed");
a.close();
b.close();
other.close();
// Private rooms hold a disconnected seat for 90 seconds (see worker.ts).
await wait(91500);
const expired = await enter(key, a.token);
assert.equal((await once(expired, "close"))[0], 4003);
console.log("Seat expiry passed");
