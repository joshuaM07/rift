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
  for (const k of ["fire", "warp", "ko"]) assert(kinds.has(k));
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
test("Crown holder earns points, elimination transfers crown, rematch resets stats", () => {
  const g = match();
  g.mode = 2;
  g.start();
  const a = g.ps.find((o) => o.id === g.crown),
    b = g.ps.find((o) => o !== a);
  g.t = 399;
  g.step();
  assert.equal(a.bonus, 1);
  a.safe = 0;
  g.hurt(a, b.id, 150, 1, 1);
  assert.equal(g.crown, b.id);
  assert.deepEqual(
    [b.k, b.bonus, b.streak, b.damage, a.deaths],
    [1, 1, 1, 100, 1],
  );
  g.start();
  assert(g.ps.every((p) => !p.damage && !p.streak && !p.deaths && !p.bonus));
});
test("Dash respects cooldown and cannot cross a cliff", () => {
  const g = match(),
    p = g.ps[0];
  const x = p.x;
  move(p, { ...idle, dash: true, d: 1 }, g.l);
  assert.equal(p.x, x + 30);
  move(p, { ...idle, dash: true, d: -1 }, g.l);
  assert.equal(p.dashDir, 1);
  assert.equal(p.dashCd, 45);
  p.x = 17;
  p.dashCd = 0;
  move(p, { ...idle, dash: true, d: -1 }, g.l);
  assert(p.x >= 17 && g.l.clear(p.x, p.y));
});
test("Equipment choice, partial recovery and protection", () => {
  const g = match(),
    p = g.ps[0];
  const d = { x: p.x, y: p.y, g: 3, wait: 0 };
  g.drops = [d];
  g.step();
  assert.equal(p.slot, 1);
  g.interact(p.id, 0);
  assert.equal(p.slot, 3);
  g.hurt(p, 2, 60, 0, 0);
  for (let i = 0; i < 100; i++) g.step();
  assert.equal(p.h, 40);
  for (let i = 0; i < 80; i++) g.step();
  assert.equal(p.h, 65);
});
import { geodes, vents } from "../world.ts";
test("Each sealed cache has a single-shot entrance and a timed escape", () => {
  for (const { x, y } of geodes) {
    const g = match(),
      p = g.ps[0],
      side = x > 9000 ? 1 : -1;
    const d = { x, y, g: 4, wait: 0 };
    g.drops = [d];
    Object.assign(p, { x: x + side * 180, y });
    assert(g.l.clear(p.x, y));
    assert(!g.l.visible(p, d));
    g.blast({ x: x + side * 146, y, g: 1, id: p.id });
    for (let i = 0; i <= 180; i += 4) assert(g.l.clear(x + side * i, y));
    Object.assign(p, { x, y, ammo: 0 });
    g.step();
    assert.equal(p.g, 4);
    assert(g.events.some((e) => e[0] === "get"));
    assert.equal(g.fields[0].left, 60);
    for (let i = 0; i < 60; i++) g.step();
    assert.equal(g.l.rev, 2);
    assert(d.wait > 1000);
  }
});
test("Updrafts have continuous clearance and dive overrides lift", () => {
  const l = new Land();
  for (const [x, top, bottom] of vents) {
    for (let y = top; y <= bottom; y += 4) assert(l.clear(x, y));
    const p = player(1, "Test", 0, 0);
    Object.assign(p, { x, y: bottom - 50 });
    move(p, idle, l);
    assert(p.w < 0);
    move(p, { ...idle, dive: true }, l);
    assert(p.w > 0);
  }
});
test("Scarcity and telegraph for legendary replenishment", () => {
  const g = match();
  assert.equal(g.drops.length, 14);
  const rare = g.drops.filter((d) => d.g === 4 || d.g === 5);
  assert.equal(rare.length, 1);
  rare[0].wait = 60;
  g.step();
  assert(g.events.some((e) => e[0] === "drop"));
});

import { shards, contact, beacon, period, capture } from "../rush.ts";
import { points, career, settle, record } from "../league.ts";
test("Rift Rush resets contested holds, pays the holder and rotates", () => {
  const g = match();
  g.mode = 3;
  g.start();
  g.t = 1;
  const [a, b] = g.ps;
  for (let i = 0; i < 10; i++) {
    const p = beacon(i * period);
    assert(g.l.clear(p.x, p.y));
  }
  Object.assign(a, beacon(0), { safe: 0 });
  for (let i = 1; i < capture; i++) g.updateRush();
  assert.equal(a.bonus, 0);
  Object.assign(b, beacon(0), { safe: 0 });
  g.updateRush();
  assert.equal(g.control, -1);
  assert.equal(g.held, 0);
  b.x = 300;
  for (let i = 0; i < capture; i++) g.updateRush();
  assert.equal(a.bonus, 1);
  a.k = 5;
  assert.equal(points(a), 2);
  g.t = period;
  g.updateRush();
  assert.equal(g.control, 0);
  g.mode = 0;
  g.start();
  assert.equal(a.rush, false);
  assert.equal(g.held, 0);
});
test("Shards carry the shooter's credit through three delayed blasts and reset", () => {
  const g = match();
  for (const [i, p] of shards.entries()) {
    assert(g.l.clear(p.x, p.y));
    assert.equal(contact(p.x, p.y), i);
  }
  const [a, b] = g.ps;
  Object.assign(a, { x: 350, y: 510 });
  g.inputs.set(a.id, { ...idle, f: true, a: 0 });
  g.step();
  g.inputs.clear();
  assert.equal(g.fuses[0].index, 0);
  assert(!g.ignite(0, b.id));
  for (let i = 0; i < 16; i++) g.step();
  assert.equal(g.l.rev, 1);
  assert.equal(g.fuses[0].id, a.id);
  for (let i = 0; i < 12; i++) g.step();
  assert.equal(g.l.rev, 3);
  assert.deepEqual(g.spent, [0, 1, 2]);
  g.start();
  assert.equal(g.spent.length, 0);
  assert.equal(g.fuses.length, 0);
});
test("Career preserves existing records, caps top runs and rewards Rush captures", () => {
  let data = JSON.stringify({ games: 1, wins: 1, kos: 8, best: 3 });
  Object.defineProperty(globalThis, "localStorage", {
    value: {
      getItem: () => data,
      setItem: (_, s) => {
        data = s;
      },
    },
    configurable: true,
  });
  try {
    const p = player(1, "Pilot", 0, 0);
    Object.assign(p, { rush: true, bonus: 1 });
    assert.equal(career().xp, 100);
    for (let i = 0; i < 12; i++) {
      p.k = i;
      record(p, false, "Rush");
    }
    assert.equal(career().history.length, 10);
    assert.equal(career().history[0].k, 11);
    assert.equal(career().captures, 12);
    assert.equal(career().games, 13);
  } finally {
    delete globalThis.localStorage;
  }
});

import * as station from "../station.ts";
import { stationContact } from "../rush.ts";
test("Station geometry, objectives and collision indexes stay isolated on rematch", () => {
  const g = match();
  const frontier = new Land();
  g.arena = 1;
  g.start();
  const l = g.l;
  assert.equal(g.state().arena, 1);
  assert(!l.solid(146, 420) && frontier.solid(146, 420));
  for (const [x, y] of station.pads)
    assert(l.clear(x, y - 21) && l.solid(x, y));
  for (const [i, s] of station.crystals.entries())
    assert.equal(stationContact(s.x, s.y), i);
  for (const [x, y] of [...station.stops, ...station.coils])
    assert(l.clear(x, y));
  for (const p of [...station.crystals, ...g.drops, ...g.vaults, ...g.gates])
    assert(l.clear(p.x, p.y));
  for (const [x, a, b] of station.lifts)
    for (let y = a; y <= b; y += 8) assert(l.clear(x, y));
  const a = g.ps[0];
  Object.assign(a, station.doors[0], { gems: 1 });
  g.interact(a.id, 0);
  assert.equal(a.x, station.doors[1].x);
  g.blast({ x: 320, y: 932, id: a.id, g: 1 });
  const replica = new Land(g.state().arena);
  for (const op of g.edits) replica.apply(op);
  assert.deepEqual(l.cells, replica.cells);
  g.arena = 0;
  g.start();
  assert.deepEqual(g.l.cells, frontier.cells);
  assert(new Land(1).solid(320, 932));
});
test("Station pulse knocks back exposed pilots, respects cover and has a warning", () => {
  const g = match();
  g.arena = 1;
  g.start();
  const [a, b] = g.ps;
  const [x, y] = station.coils[0];
  g.t = 143;
  g.step();
  assert(g.events.some((e) => e[0] === "fuse" && e[1] === x));
  Object.assign(a, { x: x + 80, y, safe: 0 });
  Object.assign(b, { x: x - 80, y, safe: 0 });
  for (let k = -25; k <= 25; k += 4)
    g.l.cells[((y + k) >> 2) * (W / 4) + ((x - 40) >> 2)] = 1;
  g.t = 179;
  g.step();
  assert.equal(a.h, 62);
  assert(a.v > 0 && a.w < 0);
  assert.equal(b.h, 100);
});
test("Low gravity and three sealed caches use the station map", () => {
  const a = player(1, "A", 0, 0),
    b = player(2, "B", 0, 0);
  Object.assign(a, { x: 300, y: 200 });
  Object.assign(b, { x: 300, y: 200 });
  const l = new Land(1);
  move(a, idle, l);
  move(b, idle, new Land());
  assert(a.w > 0 && a.w < b.w);
  for (const { x, y } of station.caches) {
    const side = x > 9000 ? 1 : -1;
    const from = { x: x + side * 176, y };
    assert(l.clear(from.x, y));
    assert(!l.visible(from, { x, y }));
    l.apply([l.rev + 1, x + side * 140, y, 94]);
    for (let k = 0; k < 176; k += 4) assert(l.clear(x + side * k, y));
  }
});

test("rooms start human-only and bots respect spawn shields and reaction time", () => {
  const g = new Game();
  g.ps = [player(1, "Host", 0, 0), player(2, "Guest", 1, 0)];
  g.start();
  assert.equal(g.brains.size, 0);
  g.start(1);
  const [host, guest, bot] = g.ps;
  const ai = g.brains.get(bot.id);
  Object.assign(bot, {x: 500, y: 150, safe: 0});
  Object.assign(host, {x: 550, y: 150, safe: 20});
  Object.assign(guest, {x: 2800, y: 150, safe: 0});
  ai.decide(g, bot, 1);
  assert.equal(ai.target, 0);
  g.t = 6;
  host.safe = 0;
  assert.equal(ai.decide(g, bot, 1).f, false);
  assert.equal(ai.target, host.id);
  assert.equal(ai.aimAt, 16);
});

test("contracts carry excess and award only newly crossed thresholds", () => {
  const p = player(1, "Pilot", 0, 0);
  Object.assign(p, { damage: 2500, assists: 3, best: 4 });
  const a = settle(p, [100, 2, 2]);
  assert.equal(a.bonus, 165);
  assert.deepEqual(a.next, [200, 0, 0]);
  const quiet = settle(player(2, "Wing", 1, 1), a.next);
  assert.equal(quiet.bonus, 0);
  assert.deepEqual(quiet.next, a.next);
});

for (const arena of [0, 1]) test("Core Heist transfers, scores and resets on map " + arena, () => {
  const g = new Game();
  const a = player(1, "A", 0, 0), b = player(2, "B", 1, 1);
  g.ps = [a, b];
  g.mode = 4;
  g.arena = arena;
  g.start();
  const c = g.core;
  assert(g.l.clear(c.x,c.y) && g.l.clear(c.exit.x,c.exit.y));
  Object.assign(a, {x:c.x+15,y:c.y,safe:0});
  Object.assign(b, {x:c.x,y:c.y,safe:0});
  g.updateCore();
  assert.equal(c.carrier,b.id);
  b.online = false;
  g.updateCore();
  assert.equal(c.carrier,0);
  g.updateCore();
  assert.equal(c.carrier,a.id);
  a.dead = 5;
  g.updateCore();
  assert.equal(c.carrier,0);
  b.online = true;
  Object.assign(b,{x:c.x,y:c.y});
  g.updateCore();
  Object.assign(b,c.exit);
  g.updateCore();
  assert.equal(b.bonus,5);
  assert.equal(g.core.carrier,0);
  assert.notEqual(g.core,c);
  const next = g.core;
  g.t = next.until;
  g.updateCore();
  assert.notEqual(g.core,next);
  assert.equal(b.bonus,5);
  g.mode = 0;
  g.start();
  assert.equal(g.state().core,null);
});

for (const arena of [0,1]) test("Siege balances teams, relocates both cores and awards the winning side on arena "+arena,()=>{
  const g = new Game();
  g.mode = 5;
  g.arena = arena;
  g.ps = [1,2,3].map(i=>player(i,"P"+i,i,1));
  let previous = [];
  for(let round=0;round<30;round++){
    g.start(3);
    assert.equal(g.ps.filter(p=>p.team===1).length,3);
    for (const b of g.bases) {
      assert(!previous.some(a=>a.x===b.x && a.y===b.y));
      assert(g.l.clear(b.x,b.y));
    }
    previous = g.bases;
    for (const p of g.ps) assert(Math.abs(p.x-g.bases[p.team].x)<150);
  }
  const [a,b,c] = g.ps;
  c.safe = b.safe = 0;
  g.hurt(c,a.id,50,5,0);
  assert.equal(c.h,100);
  g.hurt(b,a.id,50,5,0);
  assert.equal(b.h,50);
  a.k=20;
  g.step();
  assert.equal(g.phase,1);
  g.blast({...g.bases[a.team],id:a.id,g:1});
  assert.equal(g.bases[a.team].hp,1000);
  g.blast({...g.bases[b.team],id:a.id,g:1});
  assert(g.bases[b.team].hp<1000);
  g.strike(b.team,1000);
  g.step();
  assert.equal(g.phase,2);
  assert.equal(g.winner,a.team);
  g.start();
  g.t=4199;
  g.step();
  assert.equal(g.winner,-1);
  g.mode=0;
  g.start();
  assert.equal(g.bases.length,0);
  assert(g.ps.every(p=>p.team===-1));
});

test("Siege shots pass through allies, damage the enemy core and decide timeout", () => {
  const g = new Game();
  g.mode = 5;
  g.ps = [1,2,3].map(i => player(i,"Pilot",i,0));
  g.start();
  const [a,b,c] = g.ps;
  const target = g.bases[b.team];
  Object.assign(target,{x:480,y:90});
  Object.assign(a,{x:300,y:90,safe:0});
  Object.assign(c,{x:375,y:90,safe:0});
  g.inputs.set(a.id,{...idle,f:true,a:0});
  for(let i=0;i<6;i++)g.step();
  assert.equal(c.h,100);
  assert(target.hp<1000);
  g.t=4199;
  g.step();
  assert.equal(g.winner,a.team);
});

test("Siege repairs consume gems only after damage stops and never in overtime",()=>{
  const g = new Game();
  const p = player(1,"Pilot",0,0);
  g.ps = [p];
  g.mode = 5;
  g.start();
  const base = g.bases[p.team];
  Object.assign(p,{x:base.x,y:base.y,gems:3});
  g.strike(p.team,200);
  g.interact(p.id,0);
  assert.equal(base.hp,800);
  g.t=60;
  g.interact(p.id,0);
  assert.equal(base.hp,950);
  g.interact(p.id,0);
  assert.equal(base.hp,1000);
  assert.equal(p.restored,200);
  assert.equal(p.gems,1);
  g.t=4199;
  g.step();
  assert.equal(g.phase,1);
  g.strike(1-p.team,1,p);
  assert.equal(p.coreDamage,1);
  g.step();
  assert.equal(g.winner,p.team);
  assert.equal(g.phase,2);
});

test("Orders are bounded, team scoped and cleared for rematches",()=>{
  const g = new Game();
  g.ps = [player(1,"Alice",0,0),player(2,"Bob",1,0)];
  g.mode = 5;
  g.start();
  assert(!g.rally(1,NaN,100));
  assert(!g.rally(2,-1,0));
  assert.equal(g.rally(1,800,500).until,160);
  assert(!g.rally(1,900,500));
  assert(g.rally(2,900,500));
  assert.equal(g.orders.size,2);
  assert(!("orders" in g.state()));
  g.start();
  assert.equal(g.orders.size,0);
  g.t=4799;
  g.step();
  assert.equal(g.phase,2);
  assert.equal(g.winner,-1);
});

import {chaosStep,woundTitan} from "../chaos.ts";
for(const arena of [0,1]) test("Titan contribution and storm rotation "+arena,()=>{
  const g=match();
  g.arena=arena;
  g.start(0,1,3);
  g.t=200;
  chaosStep(g);
  assert(g.l.clear(g.titan.x,g.titan.y));
  const [a,b]=g.ps;
  a.h=b.h=40;
  a.cd=100;
  woundTitan(g,a.id,g.titan.max);
  assert.equal(g.titan,null);
  assert.deepEqual([a.h,a.cd,a.trophies,b.h,b.trophies],[75,0,1,40,0]);
  g.t=g.nextStorm;
  chaosStep(g);
  const first=g.storm;
  assert(first);
  g.t+=240;
  chaosStep(g);
  assert.equal(g.storm,0);
  g.t=g.nextStorm;
  chaosStep(g);
  assert(g.storm && g.storm!==first);
  g.start();
  g.t=200;
  chaosStep(g);
  assert(!g.titan && !g.storm);
});

import {poseCycle,tumble,stepFall,elbow} from "../motion.ts";
test("Breathing, weapon cycling and reduced motion",()=>{
  const p=player(1,"Pilot",0,0);
  p.g=1;
  assert.notEqual(poseCycle(p,50,true,3000,true).breath,0);
  assert.equal(poseCycle(p,50,true,437.5,true).pump,1);
  assert.equal(poseCycle(p,50,true,750,true).pump,0);
  assert.deepEqual(poseCycle(p,50,true,440,false),{glance:0,pump:0,breath:0});
  const joint=elbow(0,0,18,0);
  assert(Math.abs(Math.hypot(joint.x,joint.y)-12)<.001);
});
test("Knockout separates gun, lands on terrain and leaves pilot untouched",()=>{
  const p={...player(2,"Pilot",0,0),x:0,y:0};
  const saved=structuredClone(p),body=tumble(p,0,1);
  for(let t=16;t<1600;t+=16) stepFall(body,t,(_,y)=>y>=100);
  const [head,hips,,,,,gun]=body.joints;
  assert(Math.abs(gun.x-hips.x)>50);
  assert(body.joints.every(j=>j.y<=100 && j.y>55));
  assert(Math.abs(Math.hypot(head.x-hips.x,head.y-hips.y)-21)<3);
  assert.deepEqual(p,saved);
});

import {Cadence,Quality} from "../pacing.ts";
test("Auto quality tolerates spikes and recovers slowly",()=>{
  const q=new Quality();
  assert.equal(q.sample(24,true),0);
  assert.equal(q.sample(60,true),0);
  for(const fps of [41,43,40,39]) q.sample(fps,true);
  assert.equal(q.level,2);
  for(let i=0;i<9;i++) q.sample(60,true);
  assert.equal(q.level,2);
  assert.equal(q.sample(60,true),1);
  assert.equal(q.sample(40,false),0);
});
test("Packet jitter compensation is bounded and resets on stale gaps",()=>{
  const cadence=new Cadence();
  for(let i=0;i<120;i++) cadence.sample(i%2?97:3);
  assert(cadence.window>50 && cadence.window<=67);
  assert(cadence.correction<=125);
  cadence.sample(1200);
  assert.equal(cadence.window,50);
});
test("Large Siege lobbies keep human pilots, balanced sides and no additional AI",()=>{
  for(const arena of [0,1]){
    const g=new Game();
    g.arena=arena;
    g.mode=5;
    g.ps=Array.from({length:15},(_,i)=>player(i+1,"Human "+i,i%8,0));
    g.start(7,1,3);
    assert.equal(g.ps.length,15);
    assert.equal(g.brains.size,0);
    for(const team of [0,1]) assert(g.ps.filter(p=>p.team===team).length>=7);
    for(const p of g.ps) assert(g.l.clear(p.x,p.y));
  }
});

import {Encoder,expand} from "../wire.ts";
test("Tracked projectiles preserve exact state through reorder, reflection and resync",()=>{
  const enc=new Encoder(true);
  const shot={id:1,g:1,x:8,y:9,v:14,w:2,life:20,bounce:0};
  const a={...shot,uid:1}, b={...shot,uid:2};
  let base;
  for(const shots of [[a,b],[{...b,x:9.815,life:19}],[{...b,id:3,bounce:1,v:-14},a],[],[b]]){
    const frame={ps:[],shots,drops:[],vaults:[]};
    const sent=JSON.parse(enc.encode(frame));
    if(shots[0]?.life===19) assert(Array.isArray(sent.shots[0]));
    base=expand(base,sent);
    assert.deepEqual(base,frame);
    if(shots[0]?.bounce===1) enc.base={};
  }
});

test("Lethal beam records the helmet contact and firing position, body shot leaves 15 HP",()=>{
  for(const offset of [0,15]){
    const g=match(),[a,b]=g.ps;
    Object.assign(a,{x:350,y:140,g:3,ammo:1});
    Object.assign(b,{x:520,y:140+offset});
    g.inputs.set(1,{...idle,f:true,a:0});
    g.step();
    const ko=g.events.find(e=>e[0]==="ko");
    if(!offset){assert(!ko);assert.equal(b.h,15);continue}
    const hit=ko[8];
    assert.equal(hit.kind,"head");
    assert.equal(hit.g,3);
    assert.equal(hit.owner,a.id);
    assert.equal(hit.fromX,a.x);
    assert(hit.y<=b.y-10);
    assert.equal(a.g,0);
  }
});
test("Reflected projectile uses its new owner and real final segment",()=>{
  const g=match(),[p,b]=g.ps;
  Object.assign(p,{x:300,y:200,h:10});
  Object.assign(b,{x:366,y:200,buff:5});
  g.inputs.set(1,{...idle,f:true});
  g.step();g.step();
  const hit=g.events.find(e=>e[0]==="ko")[8];
  assert.equal(hit.owner,2);
  assert.equal(hit.bounce,1);
  assert.equal(hit.kind,"shot");
  assert(hit.fromX>hit.x);
});
test("Blast source survives a swap, chain and void credit stay separate",()=>{
  for(const chain of [true,false]){
    const g=match(),[a,b]=g.ps;
    b.h=40;
    g.blast({id:a.id,x:b.x,y:b.y,g:chain?1:5},chain);
    const hit=g.events.find(e=>e[0]==="ko")[8];
    assert.equal(hit.kind,chain?"chain":"blast");
    assert.equal(hit.g,chain?undefined:5);
    assert.equal(hit.radius,chain?94:142);
  }
  const g=match(),[a,b]=g.ps;
  g.hurt(b,a.id,5,0,0);
  b.y=4700;
  g.step();
  const ko=g.events.find(e=>e[0]==="ko");
  assert.equal(ko[5],a.id);
  assert.equal(ko[8].kind,"void");
  assert.equal(ko[8].owner,-1);
});
test("Sky districts change flight on their own map only",()=>{
  for(const arena of [0,1]){
    const p=player(1,"Flight",0,0),l=new Land(arena);
    Object.assign(p,{x:arena?950:4610,y:380,v:0,w:0});
    assert(l.clear(p.x,p.y));
    move(p,idle,l);
    if(arena) assert(Math.abs(p.w)<.01);
    else assert(p.v>4);
  }
});

test("A storm and a living titan coexist in the same simulation snapshot",()=>{
  const g=match();
  g.start(0,1,3);
  g.t=200;
  chaosStep(g);
  assert(g.titan);
  g.t=g.nextStorm;
  chaosStep(g);
  assert(g.state().titan && g.state().storm);
});

import {activate,drumHit,updateHazards,hidden,hazard} from "../arsenal.ts";
function duel(){
  const g=match();
  const [p,b]=g.ps;
  Object.assign(p,{x:300,y:150,a:0});
  Object.assign(b,{x:383,y:150});
  return {g,p,b};
}
test("Grapple pulls a target, respects cooldown and works on walls",()=>{
  const {g,p,b}=duel();
  activate(g,p,false);
  assert(p.v>0 && b.v<0);
  activate(g,p,false);
  assert.equal(g.events.filter(e=>e[0]==="kit").length,1);
  p.x=146;p.kitAt=0;p.a=Math.PI/2;p.v=p.w=0;
  activate(g,p,false);assert(p.w>0);
});
test("Flame burst ends and respects team protection",()=>{
  const {g,p,b}=duel();
  p.kit=1;activate(g,p,false);
  for(let n=0;n<16;n++){g.t++;updateHazards(g)}
  assert.equal(g.hazards.length,0);assert(b.h<100);
  p.team=b.team=1;
  p.kitAt=0;
  const before=b.h;
  activate(g,p,false);
  for(let n=0;n<16;n++){g.t++;updateHazards(g)}
  assert.equal(b.h,before);
});
test("Sticky carries its fuse with the victim, orbital has a telegraph",()=>{
  const {g,p,b}=duel();
  p.kit=2;activate(g,p,false);
  b.x+=100;g.t=20;updateHazards(g);
  assert.equal(g.hazards[0].x,b.x);
  b.h=4;g.t=32;updateHazards(g);
  assert.equal(g.events.find(e=>e[0]==="ko")[8].kind,"sticky");
  p.kitAt=0;p.kit=5;activate(g,p,false);
  assert.equal(g.hazards[0].kind,"strike");assert.equal(g.hazards[0].end,57);
  g.t=57;updateHazards(g);
  assert(g.edits.length>=2);
});
test("Ricochet can bank up into a rival, lightning chains once per target",()=>{
  const {g,p,b}=duel();
  p.kit=3;p.a=Math.PI/2;p.x=b.x=146;b.y=65;
  activate(g,p,false);assert.equal(b.h,54);
  assert.equal(g.events.filter(e=>e[0]==="kit").length,2);
  const next=player(3,"Rival",3,0);
  Object.assign(next,{x:241,y:80,safe:0});g.ps.push(next);
  p.kit=4;p.kitAt=0;p.a=-Math.PI/2;
  activate(g,p,false);assert.equal(b.h,6);assert.equal(next.h,64);
});
test("Grounded punches and air kicks have different damage",()=>{
  for(const ground of [false,true]){
    const {g,p,b}=duel();
    if(ground)p.y=b.y=679;
    b.x=349;
    activate(g,p,true);
    assert.equal(b.h,ground?70:57);
    activate(g,p,true);assert.equal(b.h,ground?70:57);
  }
});
test("Cloak breaks on firing, gravity flip lifts, echo expires, time slows enemies",()=>{
  const {g,p,b}=duel();
  p.power=3;g.charge(p);assert(hidden(p));
  g.inputs.set(p.id,{...idle,f:true});g.step();assert(!hidden(p));
  p.power=4;p.cd=0;p.w=0;g.charge(p);move(p,idle,g.l);assert(p.w<0);
  p.power=5;p.cd=0;g.charge(p);assert.equal(g.hazards[0].kind,"echo");
  g.t+=90;updateHazards(g);assert.equal(g.hazards.length,0);
  p.power=6;p.cd=0;g.charge(p);updateHazards(g);
  assert(b.slow && !p.slow);
  g.t+=80;updateHazards(g);updateHazards(g);assert(!b.slow);
});
test("Barrel fuses remove bridge, spawn damaging rubble, and reset on rematch",()=>{
  const {g,p,b}=duel();
  assert(g.l.solid(4820,880));
  assert(drumHit(g,4680,834,p.id));
  g.t=6;updateHazards(g);
  assert(!g.l.solid(4820,880));assert(g.hazards.some(h=>h.kind==="rock"));
  Object.assign(b,{x:4820,y:910});
  g.t++;updateHazards(g);assert(b.h<100);
  for(let n=0;n<36;n++){g.t++;updateHazards(g)}
  assert.equal(g.broken&7,7);
  g.start();assert.equal(g.broken,0);assert(g.l.solid(4820,880));
});
test("Starfall relic is consumed by a single triple strike",()=>{
  const {g,p}=duel();hazard(g,"prize",p,p.id,400);updateHazards(g);
  assert(p.star);activate(g,p,false);assert(!p.star);
  assert.equal(g.hazards.filter(h=>h.kind==="strike").length,3);
});

test("Hazard deltas preserve delayed fuses, moving bombs, removal and replacement",()=>{
  const enc=new Encoder(true), g=match();
  let base;
  const verify=()=>{
    const m=g.state();
    base=expand(base,JSON.parse(enc.encode(m)));
    assert.deepEqual(base.hazards,JSON.parse(JSON.stringify(m.hazards)));
  };
  verify();
  hazard(g,"strike",g.ps[0],1,25);verify();
  hazard(g,"bomb",g.ps[1],1,32,2);verify();
  g.ps[1].x+=35;g.t++;updateHazards(g);verify();
  g.t=25;updateHazards(g);verify();
  g.t=32;updateHazards(g);verify();
});
test("Eclipse attacks vertical lanes and Bloom Maw leaves damaging spores",()=>{
  for(const arena of [0,1]){
    const {g,p,b}=duel();
    g.arena=arena;g.l=new Land(arena);
    g.chaos=1;g.t=25;g.nextTitan=900;
    g.titan={x:400,y:90,hp:80,max:100,next:25,hit:0,marks:[{x:300,y:150}]};
    Object.assign(b,{x:300,y:330});
    chaosStep(g);
    assert.equal(b.h,arena?68:100);
    assert.equal(g.hazards.some(h=>h.kind==="spore"),!arena);
    g.t+=12;updateHazards(g);
    assert.equal(p.h,arena?68:61);
  }
});

import {sites,train} from "../frontiers.ts";
import {advance} from "../rules.ts";
function expansion(mode,arena=3){
 const g=match();g.arena=arena;g.mode=mode;g.start();
 for(const p of g.ps)p.safe=0;
 return g;
}
test("All 48 new landings have clearance and ground",()=>{
 for(let a=2;a<=4;a++){
  const l=new Land(a);
  for(const [x,y] of sites[a])assert.ok(l.clear(x,y-21)&&l.solid(x,y+1),[a,x,y].join());
 }
});
test("Six credited kills complete the weapon ladder",()=>{
 const g=expansion(6),[p,v]=g.ps;
 for(let k=1;k<=6;k++){
   g.spawn(v);v.safe=0;g.hurt(v,p.id,500,0,0);advance(g);
   assert.equal(p.g,Math.min(5,k));
 }
 assert.equal(g.winner,p.id);
});
test("Infection converts last survivor",()=>{
 const g=expansion(7),p=g.ps.find(p=>!p.team),v=g.ps.find(p=>p.team);
 g.hurt(p,v.id,500,0,0);advance(g);assert.equal(g.winner,1);assert.equal(p.team,1);
});
test("Dropped flag returns and three captures decide CTF",()=>{
 const g=expansion(8),[p,v]=g.ps,own=g.flags[p.team],enemy=g.flags[v.team];
 const go=f=>{p.x=f.x;p.y=f.y;advance(g)};
 go(enemy);assert.equal(enemy.carrier,p.id);p.dead=1;v.x=0;advance(g);
 g.t+=225;advance(g);assert.equal(enemy.reset,0);
 p.dead=0;
 for(let i=0;i<3;i++){go(enemy);go(own)}
 assert.equal(g.winner,p.team);
});
test("Last pilot wins, late arrivals spectate",()=>{
 const g=expansion(9),[p,v]=g.ps;g.t=1;
 const late=player(3,"Late",2,0);g.ps.push(late);g.spawn(late);assert.ok(late.dead);
 g.hurt(v,p.id,500,0,0);g.step();assert.equal(g.winner,p.id);
});
test("Train damage follows the locomotive",()=>{
 const g=expansion(0),p=g.ps[0];g.t=100;p.x=train(g.t);p.y=2360;advance(g);assert.ok(p.h<100);
});
test("Side preferences cannot stack a team",()=>{
 const g=match();g.mode=8;
 for(const p of g.ps)p.preferred=1;
 g.start(4);assert.equal(g.ps.filter(p=>p.team===1).length,3);
 assert.ok(g.ps.slice(0,2).every(p=>p.team===1));
});
test("Lava and shrinking ring deal authoritative damage",()=>{
 const g=expansion(9,2),p=g.ps[0];g.t=100;p.y=4300;advance(g);
 assert.ok(p.h<100);const h=p.h;g.t=3000;p.x=500;p.y=500;advance(g);assert.ok(p.h<h);
});

test("Light snapshots stay within half a thousandth and save bandwidth",()=>{
 const g=expansion(8),lean=new Encoder(true,true),old=new Encoder(true);
 let base,bytes=0,prior=0;
 for(let i=0;i<150;i++){
   const p=g.ps[0];p.x=850+Math.sin(i)*190;p.a=i/Math.PI;
   for(const pilot of g.ps){pilot.y=900+Math.sin(i)*23;pilot.v=Math.cos(i)*12;pilot.w=Math.sin(i)*4}
   const exact=p.x,frame=g.state();
   const line=lean.encode(frame);bytes+=line.length;prior+=old.encode(frame).length;
   base=expand(base,JSON.parse(line));
   assert.equal(p.x,exact);assert.ok(Math.abs(base.ps[0].x-exact)<.000501);
   assert.equal(base.ps[0].id,p.id);
   assert.equal(base.mode,8);assert.equal(base.rev,frame.rev);
   if(i===75)lean.base={};
 }
 assert.ok(bytes<prior*.85);
});
for(const mode of [7,9])test("Brief network loss preserves round in mode "+mode,()=>{
 const g=expansion(mode),p=g.ps.find(p=>p.team!==1);
 p.online=false;g.grace.set(p.id,240);g.t=239;advance(g);
 assert.equal(g.phase,1);p.online=true;g.grace.delete(p.id);advance(g);
 assert.equal(g.phase,1);p.online=false;advance(g);assert.equal(g.phase,2);
});

import {soulStep,experiment,grow,forms,prototypes} from "../soul.ts";
function living(mode=5){
 const g=match();g.living=true;g.mode=mode;g.start();
 g.ps.forEach((p,i)=>Object.assign(p,{safe:0,x:400+120*i,y:120,h:100,pet:i}));
 return g;
}
test("All eight companions hit autonomously, respect teams, cover and KO",()=>{
 for(let i=0;i<8;i++){
  const g=living(),[a,b]=g.ps;a.pet=i;g.t=35;
  soulStep(g);assert.ok(b.h<100);const h=b.h;
  a.nap=60;soulStep(g);assert.equal(b.h,h);
  a.gems=1;g.interact(a.id,5);assert.equal(a.nap,0);
  g.l.apply([1,460,120,-30]);soulStep(g);assert.equal(b.h,h);
  g.l.apply([2,460,120,35]);b.team=a.team;soulStep(g);assert.equal(b.h,h);
 }
});
test("Corrupted hunts both teams, drops mana and damage interrupts a capture",()=>{
 const g=living(),[a,b]=g.ps;g.t=200;chaosStep(g);
 const boss=g.titan;assert.ok(boss?.corrupted);
 Object.assign(boss,{x:460,y:120,next:200,marks:[{x:460,y:120}]});
 chaosStep(g);assert.ok(a.h<100&&b.h<100);
 woundTitan(g,a.id,boss.hp);assert.ok(g.mana);assert.equal(g.titan,null);
 a.regen=0;soulStep(g);assert.equal(g.mana.owner,a.id);
 g.t+=79;g.hurt(a,b.id,2,0,0);assert.equal(g.mana.owner,0);
 b.regen=0;soulStep(g);assert.equal(g.mana.owner,b.id);
 g.t+=80;soulStep(g);assert.equal(b.asc,g.t+600);assert.equal(b.rank,3);
 assert.equal(g.mana,null);assert.equal(b.h,175);
 g.t=b.asc;soulStep(g);assert.equal(b.h,100);
 g.start();assert.equal(b.rank,0);assert.equal(b.asc,0);
});
test("Only allied Apex pets fuse and cooldown survives fusion expiry",()=>{
 const g=living(),[a,b]=g.ps;g.t=20;b.x=a.x+50;
 grow(g,a,120);grow(g,b,120);soulStep(g);assert.equal(a.fusion,0);
 b.team=a.team;soulStep(g);assert.equal(a.fusion,260);assert.equal(b.pair,a.id);
 g.t=300;soulStep(g);assert.equal(a.fusion,260);
});
test("Ritual can be hijacked or completed and does not consume portal travel",()=>{
 const g=living(),[a,b]=g.ps;
 Object.assign(a,g.gates[0]);Object.assign(b,g.gates[0]);a.gems=3;
 g.interact(a.id,5);g.interact(b.id,5);assert.equal(b.gems,1);assert.equal(a.ritual,0);
 a.gems=3;g.interact(a.id,5);g.t=60;soulStep(g);assert.equal(a.gems,0);assert.equal(a.dragon,460);
 a.gems=3;g.interact(a.id,0);assert.equal(a.gems,2);
});
test("Nemesis, revenge and weapon-specific mutation reset on rematch",()=>{
 const g=living(0),[a,b]=g.ps;a.choice=4;
 for(let i=0;i<5;i++){
   b.safe=b.dead=0;b.h=10;g.hurt(b,a.id,15,0,0,{kind:"shot",g:0,x:b.x,y:b.y});
 }
 assert.equal(a.mutant,4);assert.equal(b.losses,5);b.dead=0;b.h=100;
 g.hurt(a,b.id,500,0,0);assert.equal(b.losses,0);assert.ok(b.gems>=2);
 g.start();assert.equal(a.mutant,-1);
});
test("All vault experiments consume once, terrain reconstructs from edit history",()=>{
 for(const [i] of prototypes.entries()){
   const g=living(),p=g.ps[0];p.proto=i;p.y=500;p.x=3000;
   experiment(g,p);assert.equal(p.proto,-1);assert.ok(g.hazards.length<=64);
   const l=new Land(g.arena);for(const op of g.edits)l.apply(op);
   assert.equal(Buffer.compare(l.cells,g.l.cells),0);
 }
 for(const [i] of forms.entries()){
   const g=living(),p=g.ps[0];p.morph=100;p.form=i;g.t=29;g.step();assert.ok(Number.isFinite(p.x));
 }
});
test("Survival alone cannot max a companion and nested terrain ops replay",()=>{
 const g=living();g.ps.pop();const p=g.ps[0];p.safe=9999;
 for(let t=1;t<=2100;t++){g.t=t;soulStep(g)}
 assert.equal(p.xp,35);assert.equal(p.rank,1);
 assert.ok(g.edits.length>=16);
 const l=new Land(g.arena);for(const op of g.edits)l.apply(op);
 assert.equal(Buffer.compare(l.cells,g.l.cells),0);
});

import {Hunt,roundTicks} from "../hunt.ts";
const joinHunt=(room,id,watch=false)=>room.enter(player(id,"Pilot"+id,id%8,id%5),watch);
test("Hunt starts solo with 4v4 and puts real players before bots",()=>{
 const g=new Game(),h=new Hunt(g);
 joinHunt(h,1);joinHunt(h,2,true);
 assert.equal(new Set(g.ps.map(p=>p.x+","+p.y)).size,8);
 assert.equal(g.ps.filter(p=>p.bot).length,7);
 assert.equal(g.ps.filter(p=>p.team===1).length,4);
 assert.ok(!h.active(2)&&!h.queue.length);
 h.enqueue(2);assert.equal(g.ps.filter(p=>p.bot).length,6);
 assert.equal(new Set(g.ps.filter(p=>!p.bot).map(p=>p.team)).size,2);
});
test("Human FIFO replaces the dead only after 100 ticks, with no bot shortcuts",()=>{
 const g=new Game(),h=new Hunt(g);
 for(let i=1;i<=10;i++)joinHunt(h,i);
 assert.deepEqual(h.queue,[9,10]);const victim=g.ps[0],team=victim.team;
 victim.safe=0;g.hurt(victim,-1,999,0,0);h.step();
 assert.equal(g.ps.length,7);assert.deepEqual(h.queue,[9,10,victim.id]);
 for(const p of g.ps)p.safe=999;
 for(let i=0;i<99;i++)h.step();
 assert.equal(g.ps.length,7);h.step();
 assert.equal(g.ps.length,8);assert.equal(g.ps.find(p=>p.id===9).team,team);
 assert.deepEqual(h.queue,[10,victim.id]);
});
test("Hunt friendly fire penalizes kills, rival kills score and boss pays",()=>{
 const g=new Game(),h=new Hunt(g);
 const [a,b,c]=g.ps;b.safe=c.safe=0;
 g.hurt(c,a.id,20,0,0);assert.equal(c.h,93);
 g.hurt(c,a.id,999,0,0);assert.equal(g.huntScore[a.team],-3);assert.equal(a.k,0);
 g.hurt(b,a.id,999,0,0);assert.equal(g.huntScore[a.team],-2);
 g.titan={corrupted:true,x:a.x,y:a.y,hp:1,max:1,hit:0,marks:[],next:0};
 woundTitan(g,a.id,100);assert.equal(g.huntScore[a.team],3);
 soulStep(g);g.t+=80;soulStep(g);assert.equal(g.huntScore[a.team],11);
});
test("Hunt keeps live seats, queue and outstanding penalties across maps",()=>{
 const g=new Game(),h=new Hunt(g);for(let i=1;i<=9;i++)joinHunt(h,i);
 const a=g.arena;h.leave(2);g.t=roundTicks-1;g.huntScore=[1,8];
 assert.equal(h.step(),true);assert.equal(g.arena,(a+1)%5);
 assert.deepEqual(h.queue,[9]);assert.equal(g.ps.length,7);assert.equal(g.phase,1);
 assert.deepEqual(g.huntScore,[0,0]);assert.equal(h.info().gaps[0][1],99);
});
test("Hunt reconnect preserves a seat, watch-only never auto deploys",()=>{
 const g=new Game(),h=new Hunt(g);joinHunt(h,1);joinHunt(h,2,true);
 assert.equal(new Set(g.ps.map(p=>p.x+","+p.y)).size,8);
 h.disconnect(1);h.step();h.reconnect(1);assert.ok(h.active(1));
 h.disconnect(1);h.clock+=160;h.step();assert.ok(!h.active(1));h.reconnect(1);
 assert.ok(!h.active(1)&&!h.active(2));assert.deepEqual(h.queue,[]);
});
test("Hunt moves idle pilots to watch while keeping all eight seats staffed",()=>{
 const g=new Game(),h=new Hunt(g);joinHunt(h,1);
 h.clock=899;h.step();assert.equal(h.active(1),false);
 assert.equal(g.ps.length,8);assert.ok(!h.queue.includes(1));assert.equal(h.tickets.size,1);
});
test("Hunt runs for two full rotations with bots, score reset and no soft lock",()=>{
 const g=new Game(),h=new Hunt(g);let changes=0;
 for(let i=0;i<roundTicks*2;i++){
   if(h.step())changes++;
   assert.equal(g.phase,1);
   assert.equal(g.ps.length+h.seats.filter(s=>!s.id).length,8);
   g.events=[];
 }
 assert.equal(changes,2);assert.equal(h.round,3);
});

import {deployment} from "../forecast.ts";
test("Hunt projects only available seats, skipping players on cooldown",()=>{
 assert.equal(deployment([210,0,0],[[0,100],[1,210]],0,0),210);
 assert.equal(deployment([210,0,0],[[0,100],[1,210]],0,1),100);
 assert.equal(deployment([210,0,0],[[0,100],[1,210]],0,2),null);
 assert.equal(deployment([240],[],1,0),240);
 assert.equal(deployment([0,0],[[0,80],[1,80]],0,1),80);
 assert.equal(deployment([0],[[0,30]],0,-1),null);
});
test("Hunt carries round progress through a KO but strips temporary power",()=>{
 const g=new Game(),h=new Hunt(g);joinHunt(h,1);
 const p=g.ps.find(p=>p.id===1);
 Object.assign(p,{rank:2,xp:70,k:6,skill:5,mutant:2,mutGun:0,asc:110,safe:0});
 g.hurt(p,-1,999,0,0);h.step();assert.ok(!h.active(1));
 h.clock+=100;h.fill();
 const q=g.ps.find(p=>p.id===1);
 assert.deepEqual([q.rank,q.xp,q.k,q.skill,q.mutant,q.deaths,q.asc,q.h],[2,70,6,5,2,1,0,100]);
 g.t=roundTicks-1;h.step();
 const next=g.ps.find(p=>p.id===1);
 assert.deepEqual([next.xp,next.k,next.mutant,next.deaths],[0,0,-1,0]);
});
test("Repeated eight-seat wipes admit the oldest eligible wave and leave observers out",()=>{
 const g=new Game(),h=new Hunt(g);
 for(let i=1;i<=24;i++)joinHunt(h,i,i>20);
 for(let wave=0;wave<20;wave++){
   const expected=h.queue.slice(0,8);
   for(const pilot of g.ps){pilot.safe=0;g.hurt(pilot,-1,999,0,0)}
   h.step();assert.equal(g.ps.length,0);
   for(let i=0;i<99;i++)h.step();
   assert.equal(g.ps.length,0);h.step();
   assert.deepEqual(g.ps.map(p=>p.id),expected);
   assert.equal(new Set([...h.queue,...g.ps.map(p=>p.id)]).size,20);
   assert.ok(g.ps.every(p=>p.id<=20&&!p.bot));
 }
});
