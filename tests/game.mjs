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
