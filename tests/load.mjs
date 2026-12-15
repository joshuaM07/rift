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
function connect(token) {
  const w = new WS(url, { origin });
  w.post = (m) => w.send(JSON.stringify({ ...m, version: 1 }));
  w.on("open", () =>
    w.post({ type: "join", name: "Bot", power: 0, c: 1, token }),
  );
  w.on("message", (data) => {
    bytes += data.length;
    frames++;
    const m = JSON.parse(data);
    if (m.token) Object.assign(w, { pilot: m.id, token: m.token });
    if (m.ps) w.state = m;
  });
  return w;
}
const peers = Array.from({ length: 8 }, () => connect());
await wait(1000);
const host = peers.find((w) => w.pilot === w.state?.host);
assert(host);
host.post({ type: "start" });
await wait(300);
let n = 0;
const pump = setInterval(() => {
  n++;
  for (const w of peers)
    if (w.readyState === 1)
      w.post({
        type: "input",
        n,
        a: 1.57,
        d: 0,
        j: false,
        f: true,
        e: n === 1,
        q: false,
        h: 999,
      });
}, 50);
await wait(1300);
const token = host.token;
host.close();
await wait(400);
const back = connect(token);
peers[peers.indexOf(host)] = back;
await wait(1200);
assert.equal(back.pilot, host.pilot);
for (const w of peers) {
  assert.equal(w.state.ps.length, 8);
  assert(w.state.rev > 0 && w.state.rev === back.state.rev);
  assert(w.state.ps.every((p) => p.h <= 100));
  assert.notEqual(w.state.host, host.pilot);
}
console.log({ frames, bytes, rev: back.state.rev });
clearInterval(pump);
peers.forEach((w) => w.close());
