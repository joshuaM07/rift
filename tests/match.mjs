import WS from "ws";
import assert from "node:assert/strict";
import { setTimeout as wait } from "node:timers/promises";
const origin = process.env.URL || "http://127.0.0.1:8787";
const url =
  origin.replace("http", "ws") +
  "/r/" +
  crypto.randomUUID().replaceAll("-", "").slice(0, 10).toUpperCase();
function connect() {
  const w = new WS(url, { origin });
  w.post = (m) => w.send(JSON.stringify({ ...m, version: 1 }));
  w.on("open", () => w.post({ type: "join", name: "Pilot", power: 0, c: 1 }));
  w.on("message", (data) => {
    const m = JSON.parse(data);
    if (m.token) w.pilot = m.id;
    if (m.ps) w.state = m;
  });
  return w;
}
const a = connect(),
  b = connect();
await wait(2000);
const host = a.pilot === a.state.host ? a : b;
host.post({ type: "start", mode: 1 });
await wait(400);
for (let n = 1; n < 4800 && host.state.phase === 1; n++) {
  for (const w of [a, b])
    w.post({
      type: "input",
      n,
      a: 1.57,
      d: 0,
      j: false,
      f: n < 19,
      e: n === 1,
      q: false,
    });
  await wait(50);
}
await wait(500);
console.log(a.state.t, b.state.t, b.state.rev);
assert(a.state.phase === 2 && b.state.phase === 2 && a.state.rev > 0);
host.post({ type: "start" });
await wait(500);
assert(
  a.state.phase === 1 && b.state.phase === 1 && !b.state.rev && !a.state.rev,
);
console.log("rematch passed");
a.close();
b.close();
