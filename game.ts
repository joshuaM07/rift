import {Mode,teamModes} from "./modes.ts";

import {sites as padsByMap,nodes,portals,liftsByMap,stock,safes,stormWind} from "./frontiers.ts";
import {extraContacts} from "./rush.ts";
import {advance,equip,type Flag} from "./rules.ts";
import {activate,drumHit,hazard,rupture,updateHazards,type Hazard} from "./arsenal.ts";
import type {Cause} from "./finish.ts";
import {district} from "./districts.ts";
import {contactHit,type Impact} from "./finish.ts";
import {hazard as seedHazard} from "./arsenal.ts";
import {waterline,riftColumn,mutations,fresh,atAltar,experiment,grow,notice,relic,rivalry,soulStep,type Mana} from "./soul.ts";
import { chaosStep, woundTitan, type Titan } from "./chaos.ts";
import {
  pads,
  lifts,
  doors,
  coils,
  phase,
  crystals,
  supplies,
  locks,
} from "./station.ts";
import { stationContact } from "./rush.ts";
import { points } from "./league.ts";
import {
  shards,
  beacon,
  contact,
  radius,
  capture,
  period,
  type Fuse,
} from "./rush.ts";
import { W, H, vents, spawnPads, build, loot, gates, vaults } from "./world.ts";
export { W, H } from "./world.ts";
import { Brain, botName } from "./bots.ts";
export const factions = ["Wardens", "Ravagers"];
export const banners = ["#45eaff", "#ff496d"];
export const integrity = 1000;
export const colors = [
  "#26edff",
  "#ff537e",
  "#ffbd34",
  "#a689ff",
  "#86fa43",
  "#ff8047",
  "#ff87ed",
  "#fff",
];
export const guns = [
  "Rattler",
  "Boomstick",
  "Disrespect",
  "Accountant",
  "The Divorce",
  "World Eater",
];
export const powers = ["Blink", "Reversal", "Overdrive","Cloak","Gravity flip","Decoy","Time field"];
export const ammo = [0, 3, 9, 5, 1, 1];
export const speeds = [76, 29, 60, 0, 32, 31],
  delays = [2, 15, 12, 24, 18, 18];
export const idle = {
  n: 0,
  d: 0,
  a: 0,
  j: false,
  f: false,
  e: false,
  q: false,
};
export type Input = typeof idle & { dash?: boolean; dive?: boolean; useKit?: boolean; melee?: boolean };
type Point = { x: number; y: number };
export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
export const clamp = (x: number, m: number) => Math.max(-m, Math.min(x, m));
export function player(id: number, name: string, c: number, power: number) {
  return {
    id,
    name,
    pet:0,choice:0,...fresh(), team: -1, preferred:-1,
    kit:0, kitAt:0, fistAt:0, star:false,slow:false,
    helm: 0, skinTrail: 0, raid: 0, trophies: 0,
    coreDamage: 0,
    restored: 0,
    c,
    power,
    x: 0,
    y: 0,
    v: 0,
    w: 0,
    h: 100,
    fuel: 100,
    a: 0,
    g: 0,
    slot: 1,
    ammo: 1,
    delay: 0,
    dead: 0,
    safe: 35,
    k: 0,
    deaths: 0,
    streak: 0,
    best: 0,
    damage: 0,
    bonus: 0,
    rush: false,
    assists: 0,
    last: -1,
    until: 0,
    jet: false,
    ack: 0,
    dashCd: 0,
    dashTime: 0,
    dashDir: 1,
    regen: 0,
    online: true,
    bot: false,
    gems: 0,
    gateCd: 0,
    cd: 0,
    buff: 0,
  };
}
export type Pilot = ReturnType<typeof player>;
type Shot = Point & {
  uid: number;
  v: number;
  w: number;
  id: number;
  g: number;
  life: number;
  bounce: number;
};
export type Edit = [number, number, number, number];
export class Land {
  cells = new Uint8Array((W * H) / 16);
  rev = 0;
  arena: number;
  constructor(arena = 0) {
    this.arena = arena;
    build(this.cells, arena);
  }
  solid(x: number, y: number) {
    return (
      x >= 0 &&
      x < W &&
      y >= 0 &&
      y < H &&
      this.cells[(y >> 2) * (W / 4) + (x >> 2)] !== 0
    );
  }
  visible(a: Point, b: Point) {
    const n = Math.ceil(dist(a, b) / 3);
    for (let k = 1; k < n; k++)
      if (this.solid(a.x + ((b.x - a.x) * k) / n, a.y + ((b.y - a.y) * k) / n))
        return false;
    return true;
  }
  clear(x: number, y: number) {
    if (x < 17 || x >= W - 17 || y < 21) return false;
    for (let i = (x - 16) >> 2; i <= (x + 16) >> 2; i++)
      for (let j = (y - 20) >> 2; j <= (y + 20) >> 2; j++)
        if (this.cells[j * (W / 4) + i]) return false;
    return true;
  }
  apply([n, x, y, r]: Edit) {
    if (n <= this.rev) return true;
    if (n !== this.rev + 1) return false;
    this.rev = n;const fill=r<0;r=Math.abs(r);
    for (
      let j = Math.max(0, (y - r) >> 2);
      j < Math.min(H / 4, (y + r) / 4);
      j++
    )
      for (
        let i = Math.max(0, (x - r) >> 2);
        i < Math.min(W / 4, (x + r) / 4);
        i++
      ) {
        if (
          (4 * i - x) ** 2 + (4 * j - y) ** 2 <= r * r &&
          !(j >= 175 && j < 179 && Math.abs(i - 38) < 15)
        )
          this.cells[j * (W / 4) + i] = +fill;
      }
    return true;
  }
}
export function move(p: Pilot, i: Input, l: Land,t=0,unlimited=false,living=false) {
  if(l.arena===4&&p.y<1950)p.v+=stormWind(t)*2;
  if(unlimited||p.asc>t)p.fuel=100;
      p.a = i.a;
  if (p.dashCd > 0) p.dashCd--;
  if (i.dash && !p.dashCd) {
    p.dashCd = 46;
    p.dashTime = 4;
    p.dashDir = Math.sign(i.d) || Math.sign(Math.cos(i.a)) || 1;
  }
  const fast = p.power === 2 && p.buff > 0;
  const floor = !l.clear(p.x, p.y + 2);
  const ice = floor && (l.arena===4||!l.arena && p.x > 9250) && p.y < 1700;
  p.jet = i.j && (fast || p.fuel >= 2);
  p.fuel = fast
    ? 100
    : p.jet
      ? p.fuel - 1.5
      : i.j
        ? p.fuel
        : Math.min(100, p.fuel + (floor ? 4 : 1.3));
  p.v = clamp(
    p.v * (ice ? 0.86 : floor ? 0.56 : 0.82) +
      i.d * (ice ? 2.3 : floor ? 6.3 : 3.1) * (fast ? 1.65 : 1),
    26,
  );
  p.w = clamp(
    p.jet
      ? floor
        ? -14
        : p.w - (fast ? 4 : 2)
      : p.w + (l.arena===1 ? 0.88 : 1.55),
    19,
  );
  for (const [x, top, bottom] of l.arena>=2?liftsByMap[l.arena]:l.arena ? lifts : vents)
    if (!i.dive && Math.abs(p.x - x) < 76 && p.y > top && p.y < bottom) {
      p.w = Math.max(-29, p.w - 5);
      p.fuel = Math.min(100, p.fuel + 3);
    }
  if(p.power===4 && p.buff && !p.jet && !i.dive)p.w=Math.max(-18,p.w-3.6);
  const current=l.arena>=2?null:district(l.arena,p.x,p.y);
  if(current===1 && !i.dive)p.v=Math.min(31,p.v+5);
  if(current===2 && !p.jet)p.w=(p.w-.88)*.91;
  if(living&&t%960>=660){
    if(l.arena!==2&&p.y>waterline(t)){p.v*=.82;p.w=p.w*.76-(i.dive?0:2.6)}
    if(!i.dive&&Math.abs(p.x-riftColumn(t))<390)p.w=Math.max(-18,p.w-3.6);
  }
  if (i.dive && !p.jet) p.w = Math.min(26, p.w + 5);
  if (p.dashTime > 0) {
    p.dashTime--;
    p.v = 30 * p.dashDir;
    p.w *= 0.25;
  }
  if(p.morph>t&&p.form===1&&p.dashTime===3){
    for(let i=150;i>=45;i-=15)if(l.clear(p.x+i*p.dashDir,p.y)){p.x+=i*p.dashDir;break}
  }
  if(p.morph>t&&p.form===3)p.v*=.8;
  if(p.slow||p.freeze>t){p.v*=.56;p.w*=.56}
  const steps = Math.ceil(Math.max(Math.abs(p.v), Math.abs(p.w)) / 3);
  for (let s = 0; s < steps; s++) {
    if (l.clear(p.x + p.v / steps, p.y)) p.x += p.v / steps;
    else if (
      floor &&
      !p.jet &&
      l.clear(p.x + p.v / steps, p.y - 4) &&
      l.clear(p.x, p.y - 4)
    ) {
      p.y -= 4;
      p.x += p.v / steps;
    } else {
      p.v = 0;
      p.dashTime = 0;
    }
    if (l.clear(p.x, p.y + p.w / steps)) p.y += p.w / steps;
    else p.w = 0;
  }
}
type Field = Point & { g: number; id: number; left: number };
export class Game {
  huntScore=[0,0];
  arena = 0;
  grace=new Map<number,number>();
  private lastStrike=new Map<number,number>();
  living=false;mana:Mana|null=null;
  unlimited=false;
  flags:Flag[]=[]; contested=false;
  get shards() {
    return this.arena>=2?nodes[this.arena]:this.arena ? crystals : shards;
  }
  get gates() {
    return this.arena>=2?portals[this.arena]:this.arena ? doors : gates;
  }
  get contact() {
    return this.arena>=2?extraContacts[this.arena]:this.arena ? stationContact : contact;
  }

  fields: Field[] = [];
  fuses: Fuse[] = [];
  spent: number[] = [];
  control = 0;
  held = 0;
  ignite(index: number | undefined, id: number, delay = 16) {
    if (index === undefined || this.spent.includes(index)) return false;
    this.spent.push(index);
    this.fuses.push({ index, id, left: delay });
    const { x, y } = this.shards[index];
    this.events.push(["fuse", x, y, index, id]);
    return true;
  }
  updateRush() {
    const b = beacon(this.t, this.arena);
    if (this.t % period === 0) {
      this.control = this.held = 0;
      this.events.push(["shift", b.x, b.y]);
    }
    const inside = this.ps.filter(
      (p) =>
        p.online &&
        !p.dead &&
        !p.safe &&
        dist(b, p) < radius &&
        this.l.visible(b, p),
    );
    if (inside.length !== 1) {
      this.control = inside.length ? -1 : 0;
      this.held = 0;
      return;
    }
    const p = inside[0];
    if (p.id !== this.control) this.held = 0;
    this.control = p.id;
    if (++this.held >= capture) {
      p.bonus++;
      this.held = 0;
      this.events.push(["claim", b.x, b.y, p.id]);
    }
  }
  serial = 0;
  crown = 0;
  nextAward = 0;
  mark(id: number) {
    this.crown = id;
    this.nextAward = this.t + 400;
    this.events.push(["crown", 0, 0, id]);
  }
  take(p: Pilot, d: Game["drops"][number]) {
    p.g = p.slot = d.g;
    p.ammo = ammo[d.g];
    d.wait = d.g >= 4 ? (this.mode === Mode.Mayhem ? 1000 : 2200) : 760;
    if (d.g >= 4) {
      this.fields.push({ x: d.x, y: d.y, g: 4, id: -1, left: 60 });
      this.events.push(["collapse", d.x, d.y, 4]);
    }
    this.events.push(["get", p.x, p.y, p.g, p.id]);
  }
  drops = loot();
  vaults = vaults();
  interact(id: number, key: number) {
    const p = this.ps.find((o) => o.id === id);
    if (
      !p ||
      p.dead ||
      !p.online ||
      this.phase !== 1 ||
      !Number.isInteger(key) ||
      key < 0 ||
      key > 5
    )
      return;
    const home = this.bases[p.team];
    if(key===5){
      if(!this.living||this.mana?.owner===id||p.ritual||this.vaults.some(v=>v.owner===id))return;
      if(p.nap>this.t&&p.gems){p.gems--;p.nap=0;notice(this,p,"Companion revived");return}
      const victim=this.ps.find(q=>q.ritual&&q.online&&q!==p&&(p.team<0||p.team!==q.team)&&dist(q,p)<76&&this.l.visible(q,p));
      if(victim){
        victim.ritual=0;victim.gems=Math.max(0,victim.gems-1);p.gems=Math.min(3,p.gems+1);
        notice(this,p,"Ritual broken • Gem stolen");notice(this,victim,"Ritual hijacked");
      }else if(atAltar(this,p)){p.ritual=this.t+60;p.safe=0;p.buff=0}
      return;
    }
    if(p.ritual||this.mana?.owner===id)return;
    if (key === 0 && home && p.gems && home.hp < integrity && home.hp > 0 &&
        this.t < 4200 && dist(p,home) < 105 &&
        this.l.visible(p,home) && !this.vaults.some(v=>v.owner===p.id)) {
      if(this.t-home.hit<60)return;
      const amount = Math.min(integrity-home.hp,150);
      p.gems--;
      p.restored += amount;
      home.hp += amount;
      this.events.push(["repair",home.x,home.y,p.team,p.name,amount]);
      return;
    }
    const v = this.vaults.find(
      (b) => dist(b, p) < 90 && this.l.visible(p, b) && b.ready <= this.t,
    );
    if (key === 0 && !v && !this.gates.some((o) => dist(o, p) < 76)) {
      const drop = this.drops.find(
        (d) => d.g !== 6 && !d.wait && dist(d, p) < 85 && this.l.visible(p, d),
      );
      if (drop) this.take(p, drop);
      return;
    }
    if (!v) {
      const n = this.gates.findIndex((b) => dist(b, p) < 76);
      if (key === 0 && n >= 0 && p.gems && p.gateCd <= this.t) {
        const end = this.gates[n ^ 1];
        if (!this.l.clear(end.x, end.y)) return;
        p.gateCd = this.t + 35;
        p.gems--;
        p.v = p.w = 0;
        this.events.push(["warp", p.x, p.y]);
        Object.assign(p, end);
        this.events.push(["warp", p.x, p.y]);
      }
      return;
    }
    if (!v.owner && key === 0) {
      v.owner = id;
      v.step = 0;
      v.until = this.t + 155;
      v.code = Array.from(
        { length: 5 },
        () => 1 + Math.floor(Math.random() * 3),
      ).join("");
      p.safe = 0;
      p.buff = 0;
      p.v = p.w = 0;
      return;
    }
    if (v.owner !== id || !key) return;
    if (key === 4 || key !== Number(v.code[v.step])) {
      v.owner = 0;
      v.ready = this.t + 30;
      if (key !== 4) this.events.push(["fail", v.x, v.y, 0, id]);
    } else if (++v.step === v.code.length) {
      v.owner = 0;
      v.ready = this.t + (this.mode === Mode.Mayhem ? 480 : 900);
      p.g = p.slot = 4 + Math.floor(Math.random() * 2);
      p.ammo = 1;
      p.gems = Math.min(3, p.gems + 1);
      p.h = Math.max(p.h,100);if(this.living)relic(this,p);
      this.events.push(["get", p.x, p.y, p.g, p.id]);
    }
  }
  charge(p: Pilot) {
    if (p.cd) return;
    if (!p.power) {
      let length = 180;
      for (; length > 28; length -= 4) {
        const x = p.x + length * Math.cos(p.a),
          y = p.y + length * Math.sin(p.a);
        if (y > H - 22 || !this.l.clear(x, y)) continue;
        this.events.push(["warp", p.x, p.y]);
        p.x = x;
        p.y = y;
        break;
      }
      if (length <= 28) return;
    } else if(p.power===5)hazard(this,"echo",p,p.id,86,Math.cos(p.a)<0?-1:1);
    else if(p.power===6)hazard(this,"slow",p,p.id,75);
    else p.buff = [0,24,70,60,50][p.power];
    p.cd = [240,300,360,380,240,280,400][p.power] / (this.mode === Mode.Mayhem ? 2 : 1);
    this.events.push(["warp", p.x, p.y, p.power]);
  }

  l = new Land();
  ps: Pilot[] = [];
  shots: Shot[] = [];
  events: any[][] = [];
  hazards:Hazard[]=[];
  broken=0;
  edits: Edit[] = [];
  t = 0;
  phase = 0;
  mode: number = Mode.Classic;
  chaos = 0;
  storm = 0;
  stormEnd = 0;
  lastStorm = 0;
  nextStorm = 0;
  nextTitan = 0;
  titan: Titan | null = null;
  bases: (Point & { hp: number; hit: number })[] = [];
  winner = -1;
  // Orders travel only to teammates. Keep them out of shared snapshots.
  orders = new Map<number, Point & { until:number; by:string }>();
  rally(id:number,x:number,y:number) {
    const p = this.ps.find(o=>o.id===id);
    if (!p?.online || p.team < 0 || !teamModes.includes(this.mode) || this.phase !== 1 ||
        !Number.isFinite(x) || !Number.isFinite(y) || x<0 || x>W || y<0 || y>H)
      return;
    const old = this.orders.get(p.team);
    if (old && old.until-this.t > 120) return;
    const order = {x:Math.round(x), y:Math.round(y), until:this.t+160, by:p.name};
    this.orders.set(p.team,order);
    return order;
  }
  private lastSites: number[] = [];
  prepareSiege() {
    const sites = (this.arena===2?padsByMap[2].slice(0,11):this.arena>=2?padsByMap[this.arena]:this.arena ? pads : spawnPads).map(([x,y]) => ({x,y:y-60}));
    const pairs = sites.flatMap((a,i) => sites.flatMap((b,j) => {
      const d = dist(a,b);
      return d >= 2300 && d <= 3900 && Math.abs(a.y-b.y) < 1750 &&
        !this.lastSites.includes(i) && !this.lastSites.includes(j) &&
        this.l.clear(a.x,a.y) && this.l.clear(b.x,b.y) ? [[i,j]] : [];
    }));
    this.lastSites = pairs[Math.floor(Math.random()*pairs.length)];
    this.bases = this.lastSites.map(i => ({...sites[i], hp:integrity, hit:-100}));
    const first = Math.floor(Math.random()*2);
    if(this.ps.every(p=>p.preferred<0)){this.ps.forEach((p,i)=>p.team=(i+first)%2);return}
    const left=[Math.floor(this.ps.length/2),Math.floor(this.ps.length/2)];
    left[first]+=this.ps.length%2;
    for(const p of [...this.ps].sort((a,b)=>Number(b.preferred>=0)-Number(a.preferred>=0))){
      p.team=left[p.preferred]>0?p.preferred:left[0]===left[1]?first:left[0]>left[1]?0:1;
      left[p.team]--;
    }
  }
  strike(team: number, damage: number, attacker?: Pilot) {
    const base = this.bases[team];
    if (!base?.hp) return;
    const dealt = Math.min(base.hp, Math.ceil(damage));
    if (attacker) attacker.coreDamage += dealt;
    base.hp -= dealt;
    if (this.t-base.hit > 35) this.events.push(["siege",base.x,base.y,team]);
    base.hit = this.t;
    if (!base.hp) this.events.push(["boom",base.x,base.y,226]);
  }
  core: { x: number; y: number; exit: Point; carrier: number; until: number } | null = null;

  rollCore(origin: Point) {
    const sites = (this.arena>=2?padsByMap[this.arena]:this.arena ? pads : spawnPads)
      .map(([x, y]) => ({ x, y: y - 42 }))
      .filter(site => this.l.clear(site.x, site.y));
    const choose = (from: Point, min: number, max: number) => {
      const nearby = sites.filter(site => dist(from, site) >= min && dist(from, site) <= max);
      const pool = nearby.length ? nearby : sites.filter(site => dist(from, site) > 500);
      return pool[Math.floor(Math.random() * pool.length)];
    };
    const start = choose(origin, 700, 2350);
    this.core = { ...start, exit: choose(start, 1400, 3500), carrier: 0, until: this.t + 900 };
  }

  updateCore() {
    const c = this.core;
    if (!c) return;
    if (this.t >= c.until) {
      this.rollCore(c);
      this.events.push(["relocate", c.x, c.y, 0]);
      return;
    }
    if (!c.carrier) {
      const p = this.ps.filter(p => p.online && !p.dead && !p.safe &&
        dist(p, c) < 62 && this.l.visible(p, c))
        .sort((a,b) => dist(a,c) - dist(b,c))[0];
      if (!p) return;
      c.carrier = p.id;
      this.events.push(["steal", c.x, c.y, p.id, p.name]);
    }
    const owner = this.ps.find(p => p.id === c.carrier);
    if (!owner || !owner.online || owner.dead) {
      c.carrier = 0;
      this.events.push(["loose", c.x, c.y, 0]);
      return;
    }
    c.x = owner.x;
    c.y = owner.y;
    if (dist(c, c.exit) < 85 && this.l.visible(c, c.exit)) {
      owner.bonus += 5;
      this.events.push(["extract", c.x, c.y, owner.id, owner.name]);
      this.rollCore(c);
    }
  }
  host = 0;
  inputs = new Map<number, Input>();
  spawn(p: Pilot) {
    if(this.mode===Mode.Infection&&p.team<0)p.team=1;
    if ((this.bases.length||this.flags.length) && p.team < 0) {
      const count = (team: number) => this.ps.filter(o=>o.team===team && o.online).length;
      p.team = count(0) <= count(1) ? 0 : 1;
    }
    const points = (this.arena>=2?padsByMap[this.arena]:this.arena ? pads : spawnPads).map(([x, y]) => ({
      x,
      y: y - 21,
    }));
    let safe = points.filter(
      (b) => this.l.clear(b.x, b.y) && this.l.solid(b.x, b.y + 22),
    );
    if(this.arena===2)safe=safe.filter(s=>s.y<2700);
    if (!safe.length) safe = [{ x: 148, y: 679 }];
    const live = this.ps.filter((o) => o !== p && !o.dead && o.online && o.x);
    if(this.mode===Mode.Hunt){
      // Spread teammates along the platform so a single blast cannot wipe a spawn stack.
      safe=safe.flatMap(b=>[0,-80,80,-160,160].map(dx=>({x:b.x+dx,y:b.y})))
        .filter(b=>this.l.clear(b.x,b.y)&&this.l.solid(b.x,b.y+22));
      if(!safe.length)safe=[{x:148,y:679}];
    }
    const home = this.bases[p.team]||this.flags[p.team]?.home;
    if (home) {
      const rows = this.ps.length>8 ? [0,-58] : [0];
      safe = rows.flatMap(dy=>[-135,135,-70,70,0].map(dx => ({x:home.x+dx,y:home.y+dy})))
        .filter(o=>this.l.clear(o.x,o.y));
      if (!safe.length) safe = [home];
    }
    // Prefer a flank about three seconds out, with a steep penalty for spawn camping.
    const score = (b: Point) => {
      if(this.mode===Mode.Hunt){
        const target=this.mana||this.titan||beacon(this.t,this.arena);
        return -Math.abs(dist(b,target)-620)-(live.some(o=>dist(o,b)<75)?3500:0)-(live.some(o=>o.team!==p.team&&dist(o,b)<400)?5000:0);
      }
      if (this.mode === Mode.Rush) {
        const d = dist(b, beacon(this.t, this.arena));
        return (
          -Math.abs(d - 720) - (live.some((o) => dist(b, o) < 470) ? 4500 : 0)
        );
      }
      if (!live.length) return 0;
      const range = Math.min(...live.map((o) => dist(b, o)));
      return range < 600 ? -10000 + range : -Math.abs(range - 1050);
    };
    Object.assign(p, safe.sort((a, b) => score(b) - score(a))[0], {
      h: 100,
      regen: 0,
      dashCd: 0,
      dashTime: 0,
      v: 0,
      w: 0,
      safe: 35,
      g: 0,
      slot: 1,
      ammo: 1,
      last: -1,
      dead: 0,
      buff: 0,
      fuel: 100,
    });
    if(this.mode===Mode.GunGame)equip(p);
    if(this.mode===Mode.LastStanding&&this.t>0)p.dead=1;
  }
  brains = new Map<number, Brain>();
  difficulty = 1;
  start(count = 0, difficulty = 1, chaos = 0) {
    this.hazards=[];this.broken=0;
    this.chaos = Number.isInteger(chaos) && chaos>=0 && chaos<=3 ? chaos : 0;
    this.titan = null;this.mana=null;this.lastStrike.clear();
    this.nextTitan = 200;
    this.nextStorm = 460 + Math.floor(Math.random()*120);
    this.storm = this.lastStorm = this.stormEnd = 0;
    this.ps = this.ps.filter((p) => !p.bot);
    this.brains.clear();
    this.inputs.clear();
    this.serial = 0;
    this.crown = 0;
    this.difficulty = [0, 1, 2].includes(difficulty) ? difficulty : 1;
    const num = Number.isInteger(count)
      ? Math.max(0, Math.min(count, 8 - this.ps.length))
      : 0;
    for (let n = 0; n < num; n++) {
      const color = colors.findIndex((_, i) => !this.ps.some((p) => p.c === i));
      const bot = player(1000000 + n, botName(n), color, n % 3);
      bot.bot = true;bot.pet=n%8;
      bot.helm = (n+1)%4;
      this.ps.push(bot);
      this.brains.set(bot.id, new Brain());
    }
    this.l = new Land(this.arena);
    this.edits = [];
    this.shots = [];
    this.control = this.held = 0;
    this.fuses = [];
    this.spent = [];
    this.events = [];
    this.phase = 1;
    this.t = 0;
    this.fields = [];
    this.drops = this.arena>=2?stock(this.arena):this.arena ? supplies() : loot();
    this.vaults = this.arena>=2?safes(this.arena):this.arena ? locks() : vaults();
    for (const p of this.ps)
      Object.assign(p, {
        x: 0,
        ...fresh(),job:(p.id+this.arena)%4,kitAt:0,fistAt:0,star:false,slow:false,
        raid: 0, trophies: 0,
        coreDamage: 0,
        restored: 0,
        gems: 0,
        gateCd: 0,
        k: 0,
        assists: 0,
        deaths: 0,
        damage: 0,
        streak: 0,
        best: 0,
        bonus: 0,
        rush: this.mode === Mode.Rush,
        delay: 0,
        cd: 0,
      });
    this.bases = [];
    this.winner = -1;
    this.orders.clear();
    for (const p of this.ps) p.team = -1;
    this.grace.clear();this.flags=[];this.contested=this.ps.filter(p=>p.online).length>1;
    if(this.mode===Mode.Siege||this.mode===Mode.CaptureFlag)this.prepareSiege();
    if(this.mode===Mode.CaptureFlag){
      this.flags=this.bases.map(({x,y})=>({x,y,home:{x,y},carrier:0,score:0,reset:0}));
      this.bases=[];
    }
    if(this.mode===Mode.GunGame){this.drops=[];this.vaults=[]}
    if(this.mode===Mode.Infection){
      this.ps.forEach(p=>p.team=0);
      if(this.ps.length>1)this.ps[Math.floor(Math.random()*this.ps.length)].team=1;
    }
    for (const p of this.ps) this.spawn(p);
    this.core = null;
    if (this.mode === Mode.Heist && this.ps.length) this.rollCore(this.ps[0]);
    if (this.mode === Mode.Crown && this.ps.length)
      this.mark(this.ps[Math.floor(Math.random() * this.ps.length)].id);
  }
  hurt(p: Pilot, id: number, h: number, v: number, w: number, hit?:Impact) {
    if (p.safe || p.dead) return;
    if(hit?.kind==="head") h*=1.25;
    const attacker = this.ps.find((o) => o.id === id);
    if (attacker && attacker !== p && p.team >= 0 && attacker.team === p.team) {
      if(this.mode!==Mode.Hunt)return;
      h*=.35;v*=.35;w*=.35;
    }
    if(this.living){
      if(p.pet===3&&p.nap<=this.t&&h<500){h*=.86;grow(this,p,3)}
      if(p.morph>this.t&&p.form===3)h*=.62;
      if(attacker&&attacker!==p){
        if(attacker.asc>this.t)h*=1.35;
        if(hit?.kind!=="pet"){
          const a=attacker;
          grow(this,a,a.pet===0&&hit?.kind==="blast"?10:
            a.pet===1&&this.t-(this.lastStrike.get(a.id)??-100)<16?3:
            a.pet===4&&h>=12?2:1);
          this.lastStrike.set(a.id,this.t);
          if((hit?.kind==="shot"||hit?.kind==="head"||hit?.kind==="blast")&&hit.g===a.mutGun){
            if(a.mutant===0){p.burn=this.t+32;p.scorch=a.id}
            if(a.mutant===1){v*=2.5;w*=2.5;h*=1.24;seedHazard(this,"bomb",p,a.id,10,-1)}
            if(a.mutant===2&&!a.dead)a.h=Math.min(Math.max(a.h,100),a.h+4);
          }
        }
      }
      if(h>=45&&p.nap<=this.t)p.nap=this.t+130;
      p.ritual=0;
      if(this.mana?.owner===p.id)this.mana.owner=0;
    }
    const dealt=Math.min(p.h,Math.ceil(h));
    if (attacker && attacker !== p) attacker.damage += dealt;
    if(p.power===3)p.buff=0;
    p.regen = 105;
    p.h -= Math.ceil(h);
    p.v += v;
    p.w += w;
    this.events.push([
      "hit",
      p.x,
      p.y,
      id,
      p.id,
      dealt,
      attacker?.x,
      attacker?.y,
      ...(hit?.kind==="head"?["head"]:[]),
    ]);
    if (p.h <= 0) {
      let killer = this.ps.find(
        (o) =>
          o.id ===
          (id === p.id || id < 0 ? (this.t < p.until ? p.last : -1) : id),
      );
      if(this.mode===Mode.Hunt&&killer&&killer!==p){
        if(killer.team===p.team){
          this.huntScore[p.team]-=3;
          this.events.push(["soul",p.x,p.y,0,"Team kill • −3 for "+factions[p.team]]);
          killer=undefined;
        }else this.huntScore[killer.team]++;
      }
      p.asc=p.dragon=p.morph=p.fusion=p.burn=p.ritual=0;
      p.deaths++;if(this.mode===Mode.Infection)p.team=1;
      p.streak = 0;
      if (killer) {
        rivalry(this,p,killer);if(this.living&&hit?.g!==undefined&&hit.g>=0&&hit.g<=5&&killer.mutant<0){
          const idx=hit.g,shift=idx*3;
          killer.skill+=1<<shift;
          if(((killer.skill>>shift)&7)===5){
            killer.mutant=killer.choice;killer.mutGun=idx;
            notice(this,killer,guns[idx]+" • "+mutations[killer.choice]);
          }
        }
        killer.k++;if(this.mode===Mode.GunGame)equip(killer);
        if (!killer.dead) killer.streak++;
        killer.best = Math.max(killer.best, killer.streak);
      }
      if (this.crown === p.id) {
        if (killer) killer.bonus++;
        this.mark(killer?.id || 0);
      }
      if (this.t < p.until && killer?.id !== p.last) {
        const a = this.ps.find((o) => o.id === p.last);
        if (a) {a.assists++;if(a.pet===7)grow(this,a,12)}
      }
      p.dead = this.mode===Mode.Infection?28:42;
      this.events.push([
        "ko",
        p.x,
        p.y,
        killer?.name || "Void",
        p.name,
        killer?.id,
        p.id,
        killer?.streak,
        hit && {...hit,owner:id},
      ]);
    } else if (id !== p.id) {
      p.last = id;
      p.until = this.t + 80;
    }
  }
  blast(s: Point & { g: number; id: number }, chain=false,source?:Cause) {
    const r = s.g === 4 ? 226 : s.g === 5 ? 142 : 94;
    if (this.bases.length) {
      const user = this.ps.find(p=>p.id===s.id);
      if (user && user.team >= 0) {
        const base = this.bases[1-user.team];
        const falloff = 1 - Math.max(0,dist(base,s)-42)/r;
        if (falloff > 0) this.strike(1-user.team,falloff*(r>100?220:95),user);
      }
    }
    const op: Edit = [this.l.rev + 1, Math.round(s.x), Math.round(s.y), r];
    this.l.apply(op);
    this.edits.push(op);
    this.events.push(["boom", s.x, s.y, r]);
    rupture(this,s,r);
    if(this.titan && dist(this.titan,s)<r+50) woundTitan(this,s.id,r>100?165:82);
    for (let i = 0; i < this.shards.length; i++)
      if (dist(this.shards[i], s) < r + 16) this.ignite(i, s.id, 6);
    for (const p of this.ps) {
      let d = dist(p, s),
        f = Math.max(0, 1 - d / (r * 1.45));
      if (f)
        this.hurt(
          p,
          s.id,
          (r > 100 ? 168 : 112) * f * (p.id === s.id ? 0.55 : 1),
          (32 * f * (p.x - s.x)) / (d || 1),
          (27 * f * (p.y - s.y)) / (d || 1) - 6,
          {kind:source??(chain?"chain":"blast"),x:s.x,y:s.y,g:chain||source?undefined:s.g,radius:r},
        );
    }
  }
  step() {
    if (this.phase !== 1) return;
    this.t++;
    updateHazards(this);
    if (this.chaos||this.living) chaosStep(this);
    if(this.living)soulStep(this);
    if (this.arena===1)
      for (const [i, [x, y]] of coils.entries()) {
        const tick = phase(this.t, i);
        if (tick === 144) this.events.push(["fuse", x, y, 0]);
        if (tick === 0) {
          this.events.push(["pulse", x, y, 0]);
          for (const p of this.ps) {
            const r = Math.hypot(p.x - x, p.y - y);
            if (p.online && !p.dead && r <= 205 && this.l.visible({ x, y }, p))
              this.hurt(p, -1, 38, Math.sign(p.x - x || 1) * 33, -27,{kind:"coil",x,y,radius:205});
          }
        }
      }
    const due = this.fuses.filter((f) => --f.left === 0);
    if (due.length) {
      this.fuses = this.fuses.filter((f) => f.left > 0);
      for (const f of due)
        this.blast({ ...this.shards[f.index], id: f.id, g: 1 },true);
    }
    if (this.mode === Mode.Crown) {
      const live = this.ps.filter((o) => o.online && !o.dead);
      const royal = live.find((o) => o.id === this.crown);
      if (!royal && live.length)
        this.mark(live[Math.floor(Math.random() * live.length)].id);
      else if (
        royal &&
        this.t >= this.nextAward &&
        this.ps.filter((o) => o.online).length > 1
      ) {
        royal.bonus++;
        this.nextAward = this.t + 400;
        this.events.push(["hold", royal.x, royal.y, royal.id]);
      }
    }
    for (const b of this.vaults)
      if (b.owner) {
        const p = this.ps.find((o) => o.id === b.owner);
        if (!p || p.dead || !p.online || this.t >= b.until || dist(b, p) >= 90)
          b.owner = 0;
      }
    for (const d of this.drops)
      if (d.wait) {
        if (--d.wait === 59 && d.g >= 4 && d.g < 6)
          this.events.push(["drop", d.x, d.y, d.g]);
      }
    this.fields = this.fields.filter((b) => {
      if (!--b.left) {
        this.blast(b);
        return false;
      }
      if (b.g === 5)
        for (const o of [...this.ps, ...this.shots]) {
          const d = dist(o, b);
          if (d > 245) continue;
          if ("team" in o && o.team >= 0 && o.id !== b.id &&
              this.ps.find(p=>p.id===b.id)?.team === o.team) continue;
          const f = ((1 - d / 245) * 6) / Math.max(24, d);
          o.v = clamp(o.v + (b.x - o.x) * f, 80);
          o.w = clamp(o.w + (b.y - o.y) * f, 80);
        }
      return true;
    });
    for (const p of this.ps) {
      if (!p.online) continue;
      if (p.dead) {
        if(this.mode===Mode.LastStanding)continue;
        if (!--p.dead) this.spawn(p);
        continue;
      }
      const i: Input =
        this.brains.get(p.id)?.decide(this,p,this.mode===Mode.Hunt?[0,0,1,1,1,1,2,2][p.c]:this.difficulty) ||
        this.inputs.get(p.id) ||
        idle;
      p.ack = i.n;
      if (p.safe) p.safe--;
      if (p.delay) p.delay--;
      if (p.cd) p.cd--;
      if (p.buff) p.buff--;
      if (p.regen) p.regen--;
      else if (p.h < 65 && this.t % 3 === 0) p.h = Math.min(65, p.h + 2);
      
      p.a = i.a;
      if (this.vaults.some((b) => b.owner === p.id)) {
        p.v = p.w = 0;
        p.jet = false;
        continue;
      }
      if(this.mana?.owner===p.id||p.ritual){p.v=p.w=0;p.jet=false;continue}
      if (i.q) {
        this.charge(p);
        i.q = false;
      }
      for (const d of this.drops)
        if (!d.wait && dist(p, d) < 39 && this.l.visible(p, d)) {
          if (d.g === 6) {
            if (p.gems < 3) {
              p.gems++;if(p.pet===6)grow(this,p,14);
              p.fuel = 100;
              d.wait = 1200;
              this.events.push(["gem", p.x, p.y, 0, p.id]);
            }
            continue;
          }
          if (p.ammo && p.slot >= 4) continue;
          if (p.bot || !p.ammo || p.slot === d.g) this.take(p, d);
        }
      if (i.e && this.mode!==Mode.GunGame) {
        p.g = p.g ? 0 : p.ammo ? p.slot : 0;
        i.e = false;
      }
      if(i.useKit || i.melee){
        if(i.useKit&&p.proto>=0)experiment(this,p);else activate(this,p,!!i.melee);
        i.useKit=i.melee=false;
      }
      const burst = i.dash && !p.dashCd;
      move(p, i, this.l,this.t,this.unlimited,this.living);
      if (i.dash) i.dash = false;
      if (burst) this.events.push(["dash", p.x, p.y, p.dashDir, p.id]);
      if (p.y > H + 20) {
        p.safe = 0;
        this.hurt(p, -1, 999, 0, 0,{kind:"void",x:p.x,y:p.y});
        continue;
      }
      if (i.f && !p.delay) {
        if(p.power===3)p.buff=0;
        p.safe = 0;
        const g = p.g,
          speed = speeds[g],
          v = Math.cos(i.a),
          w = Math.sin(i.a);
        if (g === 3) {
          let x = p.x,
            y = p.y;
          for (let r = 0; r < 1850; r += 3) {
            x += 3 * v;
            y += 3 * w;
            if ((this.l.solid(x, y)&&!(p.mutant===3&&p.mutGun===3&&r<240)) || x < 0 || x >= W || y < 0 || y >= H) break;
            if (drumHit(this,x,y,p.id))break;
            if (this.ignite(this.contact(x, y), p.id)) break;
            if (this.titan && Math.hypot(this.titan.x-x,this.titan.y-y)<52) {
              woundTitan(this,p.id,85);
              break;
            }
            const base = this.bases[1-p.team];
            if (base && Math.hypot(x-base.x,y-base.y) <= 42) {
              this.strike(1-p.team,85,p);
              break;
            }
            const target = this.ps.find(
              (o) =>
                o !== p && (this.mode===Mode.Hunt || p.team < 0 || o.team !== p.team) &&
                o.online &&
                !o.dead &&
                Math.hypot(o.x - x, o.y - y) < 21,
            );
            if (target) {
              if (!(target.power === 1 && target.buff))
                this.hurt(target, p.id, 85, 16 * v, 16 * w,contactHit(target.y,x,y,3,p.x,p.y));
              break;
            }
          }
          this.events.push(["ray", p.x, p.y, x, y]);
        } else
          for (let k of g === 2
            ? [-0.21, -0.14, -0.07, 0, 0.07, 0.14, 0.21]
            : p.mutant===4&&p.mutGun===g?[-.11,0,.11]:[0]) {
            this.shots.push({
              uid: ++this.serial,
              id: p.id,
              x: p.x,
              y: p.y,
              g,
              v: Math.cos(i.a + k) * speed,
              w: Math.sin(i.a + k) * speed,
              life: g === 2 ? 5 : 60,
              bounce: 0,
            });
          }
        this.events.push(["fire", p.x, p.y, g, p.id, i.a]);
        p.delay = p.asc>this.t||p.mutGun===g&&p.mutant>=0?Math.ceil(delays[g]*.7):delays[g];
        p.v -= v * (g ? 7 : 1);
        p.w -= w * (g ? 6 : 1);
        if (g && this.mode!==Mode.GunGame && !--p.ammo) p.g = 0;
      }
    }
    this.shots = this.shots.filter((s) => {
      let side = (this.bases.length||this.mode===Mode.Infection||this.mode===Mode.CaptureFlag) ? this.ps.find(o=>o.id===s.id)?.team ?? -1 : -1;
      const base = this.bases[1-side];
      const n = Math.ceil(Math.hypot(s.v, s.w) / 3);
      for (let k = 0; k < n; k++) {
        s.x += s.v / n;
        s.y += s.w / n;
        if (s.x < 0 || s.x >= W || s.y < 0 || s.y > H) return false;
        const wall = this.l.solid(s.x, s.y);
        if(wall&&s.life>(s.g===2?3:56)&&this.ps.some(o=>o.id===s.id&&o.mutant===3&&o.mutGun===s.g))continue;
        if(!wall && drumHit(this,s.x,s.y,s.id))return false;
        if (
          !wall &&
          s.g !== 1 &&
          s.g < 4 &&
          this.ignite(this.contact(s.x, s.y), s.id)
        )
          return false;
        if (!wall && this.titan && dist(s,this.titan)<52 && s.g!==1 && s.g<4) {
          woundTitan(this,s.id,s.g===2?12:14);
          return false;
        }
        const coreHit = !wall && base && dist(s,base)<=42;
        const p = wall || coreHit
          ? null
          : this.ps.find(
              (o) => o.online && !o.dead && o.id !== s.id && (side < 0 || o.team !== side) && Math.abs(o.x-s.x)<22 && Math.abs(o.y-s.y)<22 && dist(o, s) < 22,
            );
        if (wall || p || coreHit || (this.titan && dist(s,this.titan)<52)) {
          if (p && (p.guard>this.t||p.power === 1 && p.buff) && s.bounce < 2) {
            s.id = p.id;
            s.v *= -1;
            s.w *= -1;
            s.bounce++;
            this.events.push(["warp", p.x, p.y, 1]);
            return true;
          }
          if (s.g >= 4) {
            this.fields.push({
              x: s.x,
              y: s.y,
              id: s.id,
              g: s.g,
              left: s.g === 4 ? 32 : 50,
            });
            this.events.push(["alarm", s.x, s.y, s.g]);
          } else if (s.g === 1) this.blast(s);
          else if (coreHit) this.strike(1-side,s.g===2?12:14,this.ps.find(o=>o.id===s.id));
          else if (p)
            this.hurt(
              p,
              s.id,
              s.g === 2 ? 17 : 14,
              s.v * (s.g ? 0.11 : 0.035),
              s.w * (s.g ? 0.11 : 0.035),
              contactHit(p.y,s.x,s.y,s.g,s.x-s.v*(k+1)/n,s.y-s.w*(k+1)/n,s.uid,s.bounce),
            );
          else this.events.push(["dust", s.x, s.y]);
          return false;
        }
      }
      return --s.life > 0;
    });
    if(this.mode>=Mode.GunGame||this.arena>=2)advance(this);
    if(this.mode>=Mode.GunGame)return;
    if (this.mode === Mode.Rush) this.updateRush();
    if (this.mode === Mode.Heist) this.updateCore();
    if (this.bases.length) {
      const [a,b] = this.bases;
      if (this.t === 4200 && a.hp && a.hp === b.hp)
        this.events.push(["overtime",a.x,a.y,0]);
      if (!a.hp || !b.hp || this.t >= 4800 || (this.t >= 4200 && a.hp !== b.hp)) {
        this.winner = a.hp === b.hp ? -1 : a.hp > b.hp ? 0 : 1;
        this.phase = 2;
      }
      return;
    }
    if (this.t >= 4200 || this.ps.some((p) => points(p) >= 15)) this.phase = 2;
  }
  state() {
    return {
      hazards:this.hazards,broken:this.broken,
      titan: this.titan, storm: this.storm, stormEnd: this.stormEnd, chaos: this.chaos,
      bases: this.bases,
      living:this.living,mana:this.mana,winner: this.winner, unlimited:this.unlimited, flags:this.flags,
      core: this.core,
      fields: this.fields,
      fuses: this.fuses,
      spent: this.spent,
      control: this.control,
      held: this.held,
      crown: this.crown,
      nextAward: this.nextAward,
      drops: this.drops,
      vaults: this.vaults,
      ps: this.ps,
      shots: this.shots,
      t: this.t,
      phase: this.phase,
      host: this.host,
      mode: this.mode,
      arena: this.arena,
      rev: this.l.rev,
    };
  }
}
