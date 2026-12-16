import WS from "ws";
import { setTimeout as wait } from "node:timers/promises";
import assert from "node:assert/strict";
const origin = "http://127.0.0.1:8787";
const url =
  origin.replace("http", "ws") +
  "/r/" +
  crypto.randomUUID().replaceAll("-", "").slice(0, 10).toUpperCase();
const clients = [0, 1].map((c) => {
  const w = new WS(url, { origin });
  w.frames = new Map();
  w.on("open", () =>
    w.send(
      JSON.stringify({ type: "join", version: 6, name: "Pilot", power: 0, c }),
    ),
  );
  w.on("message", (data) => {
    const m = JSON.parse(data);
    if (m.token) w.pilot = m.id;
    if (m.ps) {
      w.host = m.host;
      w.frames.set(m.t, {
        ps: m.ps,
        mode: m.mode,
        arena: m.arena,
        control: m.control,
        held: m.held,
        spent: m.spent,
        fuses: m.fuses,
      });
    }
  });
  return w;
});
await wait(900);
clients
  .find((w) => w.host === w.pilot)
  .send(
    JSON.stringify({
      version: 6,
      type: "start",
      mode: 3,
      arena: 1,
      bots: 7,
      difficulty: 1,
    }),
  );
await wait(12000);
const [a, b] = clients;
const frames = [...a.frames.keys()].filter((t) => t > 0 && b.frames.has(t));
assert(frames.length > 160, "expected near 20 Hz over 12 seconds");
for (const t of frames) {
  const { ps, mode } = a.frames.get(t);
  assert.equal(mode, 3);
  assert.equal(a.frames.get(t).arena, 1);
  assert.deepEqual(a.frames.get(t), b.frames.get(t));
  assert.equal(ps.filter((p) => p.bot).length, 6);
}
assert(frames.some((t) => a.frames.get(t).ps.some((p) => p.bot && p.h < 100)));
console.log(frames.length, "matching snapshots with six bots");
clients.forEach((w) => w.close());
