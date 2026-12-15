import { test } from "node:test";
import assert from "node:assert/strict";
import { Game, Land, player, idle, move } from "../game.ts";
function match() {
  const g = new Game();
  g.ps = [player(1, "Alpha", 0, 0), player(2, "Beta", 1, 1)];
  g.start();
  for (const p of g.ps) p.safe = 0;
  return g;
}
test("bounded craters, duplicate, gap and anchors", () => {
  const l = new Land();
  assert(l.solid(140, 420));
  assert(!l.apply([2, 100, 440, 220]));
  assert(l.apply([1, 100, 440, 220]));
  assert(!l.solid(140, 420));
  l.apply([1, 140, 700, 220]);
  assert(l.solid(140, 680 + 20));
  for (let x = 0; x < 1800; x += 120)
    for (let y = 0; y < 1100; y += 180) l.apply([l.rev + 1, x, y, 226]);
  const g = match();
  g.l = l;
  g.spawn(g.ps[0]);
  const p = g.ps[0];
  assert(l.clear(p.x, p.y));
  assert(l.solid(p.x, p.y + 22));
});
test("terrain edits change actual movement and replay", () => {
  const g = match(),
    p = g.ps[0],
    y = p.y;
  g.blast({ ...p, g: 1 });
  p.w = 0;
  for (let i = 0; i < 6; i++) move(p, idle, g.l);
  assert(p.y > y + 20);
  const other = new Land();
  for (const op of g.edits) other.apply(op);
  assert.deepEqual(g.l.cells, other.cells);
});
test("weapon cooldown, reflection and credit", () => {
  const g = match(),
    [p, b] = g.ps;
  Object.assign(b, { x: p.x + 66, y: p.y, buff: 5 });
  g.inputs.set(1, { ...idle, f: true });
  g.step();
  assert.equal(g.shots[0].id, 2);
  g.step();
  assert(p.h < 100);
  assert.equal(g.shots.length, 0);
  g.hurt(p, -1, 999, 0, 0);
  assert.equal(b.k, 1);
  for (let i = 0; i < 42; i++) g.step();
  assert.equal(p.h, 100);
  assert(p.safe);
});
test("legendary warning and single use", () => {
  for (const gun of [4, 5]) {
    const g = match(),
      p = g.ps[0];
    Object.assign(p, { g: gun, ammo: 1 });
    g.inputs.set(1, { ...idle, f: true, a: Math.PI / 2 });
    g.step();
    assert.equal(p.g, 0);
    assert.equal(p.ammo, 0);
    assert.equal(g.fields.length, 1);
    g.inputs.clear();
    for (let i = 0; i < 30; i++) g.step();
    assert.equal(g.l.rev, 0);
    for (let i = 0; i < 21; i++) g.step();
    assert.equal(g.l.rev, 1);
  }
});
test("safe blink, cooldown and round reset", () => {
  const g = match(),
    p = g.ps[0];
  p.a = Math.PI;
  g.charge(p);
  assert(g.l.clear(p.x, p.y));
  const x = p.x;
  p.a = 0;
  g.charge(p);
  assert.equal(x, p.x);
  g.blast({ ...p, g: 4 });
  g.t = 4199;
  g.step();
  assert.equal(g.phase, 2);
  g.start();
  assert.equal(g.l.rev, 0);
  assert.equal(g.t, 0);
});
test("AI opponents use real weapons and finish a match", () => {
  const g = new Game();
  g.ps = [player(1, "Pilot", 0, 0)];
  g.mode = 1;
  g.start(3, 1);
  const kinds = new Set();
  while (g.phase === 1) {
    g.step();
    for (const e of g.events.splice(0)) kinds.add(e[0]);
  }
  assert(g.ps.some((p) => p.bot && p.k > 0));
  assert(g.t === 4200 || g.ps.some((p) => p.k >= 15));
  assert(g.l.rev > 0);
  for (const k of ["fire", "warp", "get", "alarm", "ko"]) assert(kinds.has(k));
  g.start(7, 2);
  assert.equal(g.ps.length, 8);
  assert.equal(g.l.rev, 0);
  g.start();
  assert.equal(g.ps.length, 1);
  assert.equal(g.brains.size, 0);
});
test("room capacity and malformed difficulty", () => {
  const g = match();
  g.start(1000, -2);
  assert.equal(g.ps.length, 8);
  assert.equal(g.difficulty, 1);
  g.start("7", 2);
  assert.equal(g.ps.length, 2);
});
import { spawnPads, gates, vaults, loot, W, H } from "../world.ts";
test("All Frontier spawn pads, relics, rifts and vaults have clearance", () => {
  const land = new Land();
  for (const [x, y] of spawnPads) {
    assert(land.clear(x, y - 21));
    assert(land.solid(x, y));
  }
  for (const b of [...gates, ...loot(), ...vaults()])
    assert(land.clear(b.x, b.y));
  const copy = new Land();
  for (const op of [
    [1, W - 30, H - 40, 226],
    [2, 5220, 1640, 94],
  ]) {
    assert(land.apply(op));
    assert(copy.apply(op));
  }
  assert(!land.solid(W - 30, H - 40));
  assert.deepEqual(copy.cells, land.cells);
});
test("Exposed vault requires proximity, sequence and exclusive use", () => {
  const g = match(),
    [a, b] = g.ps,
    v = g.vaults[0];
  g.interact(1, 0);
  assert.equal(v.owner, 0);
  Object.assign(a, { x: v.x, y: v.y, safe: 12 });
  g.interact(1, 0);
  assert.equal(v.owner, 1);
  assert.equal(a.safe, 0);
  g.inputs.set(1, { ...idle, d: 1, f: true, j: true });
  g.step();
  assert.equal(a.x, v.x);
  assert.equal(g.shots.length, 0);
  g.interact(b.id, Number(v.code[0]));
  assert.equal(v.step, 0);
  g.interact(1, (Number(v.code[0]) % 3) + 1);
  assert.equal(v.owner, 0);
  g.t = v.ready;
  g.interact(1, 0);
  for (const n of v.code) g.interact(1, Number(n));
  assert(a.g >= 4 && a.gems === 1 && a.ammo === 1);
  Object.assign(a, gates[0]);
  g.interact(1, 0);
  assert.equal(a.x, gates[1].x);
  assert.equal(a.gems, 0);
  g.interact(1, 0);
  assert.equal(a.x, gates[1].x);
});
