import { Brain, botName } from "./bots.ts";
export const W = 1600,
  H = 880,
  colors = [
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
export const powers = ["Blink", "Reversal", "Overdrive"];
export const ammo = [0, 3, 9, 5, 1, 1];
const speeds = [76, 29, 60, 0, 32, 31],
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
export type Input = typeof idle;
type Point = { x: number; y: number };
export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
export const clamp = (x: number, m: number) => Math.max(-m, Math.min(x, m));
export function player(id: number, name: string, c: number, power: number) {
  return {
    id,
    name,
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
    ammo: 3,
    delay: 0,
    dead: 0,
    safe: 35,
    k: 0,
    assists: 0,
    last: -1,
    until: 0,
    jet: false,
    ack: 0,
    online: true,
    bot: false,
    cd: 0,
    buff: 0,
  };
}
export type Pilot = ReturnType<typeof player>;
type Shot = Point & {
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
  constructor() {
    for (let y = 0; y < H; y += 4)
      for (let x = 0; x < W; x += 4) {
        const d = Math.abs(x - 800),
          rock = (cx: number, top: number, r: number, b: number) =>
            y >= top &&
            y < top + b &&
            Math.abs(d - cx) <
              r * (1 - 0.69 * ((y - top) / b) ** 2) + 5 * Math.sin(y * 0.16);
        if (
          (rock(0, 548, 544, 286) &&
            !(d < 300 && y > 636 && y < 726 && d > 48)) ||
          rock(674, 420, 116, 112) ||
          rock(372, 308, 144, 94) ||
          rock(0, 220, 110, 64) ||
          rock(650, 700, 112, 52) ||
          rock(0, 460, 94, 93)
        )
          this.cells[(y / 4) * 400 + x / 4] = 1;
      }
  }
  solid(x: number, y: number) {
    return (
      x >= 0 &&
      x < W &&
      y >= 0 &&
      y < H &&
      this.cells[(y >> 2) * 400 + (x >> 2)] !== 0
    );
  }
  clear(x: number, y: number) {
    if (x < 17 || x >= W - 17 || y < 21) return false;
    for (let i = (x - 16) >> 2; i <= (x + 16) >> 2; i++)
      for (let j = (y - 20) >> 2; j <= (y + 20) >> 2; j++)
        if (this.cells[j * 400 + i]) return false;
    return true;
  }
  apply([n, x, y, r]: Edit) {
    if (n <= this.rev) return true;
    if (n !== this.rev + 1) return false;
    this.rev = n;
    for (let j = Math.max(0, (y - r) >> 2); j < Math.min(220, (y + r) / 4); j++)
      for (
        let i = Math.max(0, (x - r) >> 2);
        i < Math.min(400, (x + r) / 4);
        i++
      ) {
        if (
          (4 * i - x) ** 2 + (4 * j - y) ** 2 <= r * r &&
          !(j >= 175 && j < 179 && Math.abs(Math.abs(i - 200) - 162) < 15)
        )
          this.cells[j * 400 + i] = 0;
      }
    return true;
  }
}
export function move(p: Pilot, i: Input, l: Land) {
  p.a = i.a;
  const fast = p.power === 2 && p.buff > 0;
  const floor = !l.clear(p.x, p.y + 2);
  p.jet = i.j && (fast || p.fuel >= 2);
  p.fuel = fast
    ? 100
    : p.jet
      ? p.fuel - 2
      : i.j
        ? p.fuel
        : Math.min(100, p.fuel + (floor ? 3 : 1));
  p.v = clamp(
    p.v * (floor ? 0.56 : 0.82) + i.d * (floor ? 5 : 2.4) * (fast ? 1.65 : 1),
    26,
  );
  p.w = clamp(p.jet ? (floor ? -14 : p.w - (fast ? 4 : 2)) : p.w + 1.55, 19);
  const steps = Math.ceil(Math.max(Math.abs(p.v), Math.abs(p.w)) / 3);
  for (let s = 0; s < steps; s++) {
    if (l.clear(p.x + p.v / steps, p.y)) p.x += p.v / steps;
    else p.v = 0;
    if (l.clear(p.x, p.y + p.w / steps)) p.y += p.w / steps;
    else p.w = 0;
  }
}
type Field = Point & { g: number; id: number; left: number };
export class Game {
  fields: Field[] = [];
  drops = [
    { x: 430, y: 264, g: 2, wait: 0 },
    { x: 1170, y: 264, g: 3, wait: 0 },
    { x: 800, y: 415, g: 1, wait: 0 },
    { x: 800, y: 169, g: 4, wait: 160 },
    { x: 980, y: 490, g: 5, wait: 400 },
  ];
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
    } else p.buff = p.power === 1 ? 24 : 70;
    p.cd = [240, 300, 360][p.power] / (this.mode ? 2 : 1);
    this.events.push(["warp", p.x, p.y, p.power]);
  }

  l = new Land();
  ps: Pilot[] = [];
  shots: Shot[] = [];
  events: any[][] = [];
  edits: Edit[] = [];
  t = 0;
  phase = 0;
  mode = 0;
  host = 0;
  inputs = new Map<number, Input>();
  spawn(p: Pilot) {
    let points = [146, 1454, 432, 1168, 800, 540, 1060, 300, 1300].map(
      (x, k) => ({ x, y: [399, 399, 287, 287, 199, 527, 527, 527, 527][k] }),
    );
    let safe = points.filter(
      (b) => this.l.clear(b.x, b.y) && this.l.solid(b.x, b.y + 22),
    );
    if (!safe.length)
      safe = [
        { x: 148, y: 679 },
        { x: 1452, y: 679 },
      ];
    let score = (b: Point) =>
      Math.min(
        1800,
        ...this.ps
          .filter((o) => o !== p && !o.dead && o.online && o.x)
          .map((o) => dist(b, o)),
      );
    Object.assign(p, safe.sort((a, b) => score(b) - score(a))[0], {
      h: 100,
      v: 0,
      w: 0,
      safe: 35,
      g: 0,
      slot: 1,
      ammo: 3,
      last: -1,
      dead: 0,
      buff: 0,
      fuel: 100,
    });
  }
  brains = new Map<number, Brain>();
  difficulty = 1;
  start(count = 0, difficulty = 1) {
    this.ps = this.ps.filter((p) => !p.bot);
    this.brains.clear();
    this.difficulty = [0, 1, 2].includes(difficulty) ? difficulty : 1;
    const num = Number.isInteger(count)
      ? Math.min(count, 8 - this.ps.length)
      : 0;
    for (let n = 0; n < num; n++) {
      const color = colors.findIndex((_, i) => !this.ps.some((p) => p.c === i));
      const bot = player(1000000 + n, botName(n), color, n % 3);
      bot.bot = true;
      this.ps.push(bot);
      this.brains.set(bot.id, new Brain());
    }
    this.l = new Land();
    this.edits = [];
    this.shots = [];
    this.events = [];
    this.phase = 1;
    this.t = 0;
    this.fields = [];
    this.drops.forEach(
      (d, k) => (d.wait = [0, 0, 0, 160, 400][k] / (1 + this.mode)),
    );
    for (const p of this.ps)
      Object.assign(p, { x: 0, k: 0, assists: 0, delay: 0, cd: 0 });
    for (const p of this.ps) this.spawn(p);
  }
  hurt(p: Pilot, id: number, h: number, v: number, w: number) {
    if (p.safe || p.dead) return;
    p.h -= Math.ceil(h);
    p.v += v;
    p.w += w;
    this.events.push(["hit", p.x, p.y, id, p.id]);
    if (p.h <= 0) {
      const killer = this.ps.find(
        (o) =>
          o.id ===
          (id === p.id || id < 0 ? (this.t < p.until ? p.last : -1) : id),
      );
      if (killer) killer.k++;
      if (this.t < p.until && killer?.id !== p.last) {
        const a = this.ps.find((o) => o.id === p.last);
        if (a) a.assists++;
      }
      p.dead = 42;
      this.events.push(["ko", p.x, p.y, killer?.name || "Void", p.name]);
    } else if (id !== p.id) {
      p.last = id;
      p.until = this.t + 80;
    }
  }
  blast(s: Point & { g: number; id: number }) {
    const r = s.g === 4 ? 226 : s.g === 5 ? 142 : 94;
    const op: Edit = [this.l.rev + 1, Math.round(s.x), Math.round(s.y), r];
    this.l.apply(op);
    this.edits.push(op);
    this.events.push(["boom", s.x, s.y, r]);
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
        );
    }
  }
  step() {
    if (this.phase !== 1) return;
    this.t++;
    for (const d of this.drops)
      if (d.wait) {
        if (--d.wait === 59 && d.g >= 4)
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
          const f = ((1 - d / 245) * 6) / Math.max(24, d);
          o.v = clamp(o.v + (b.x - o.x) * f, 80);
          o.w = clamp(o.w + (b.y - o.y) * f, 80);
        }
      return true;
    });
    for (const p of this.ps) {
      if (!p.online) continue;
      if (p.dead) {
        if (!--p.dead) this.spawn(p);
        continue;
      }
      const i =
        this.brains.get(p.id)?.decide(this, p, this.difficulty) ||
        this.inputs.get(p.id) ||
        idle;
      p.ack = i.n;
      if (p.safe) p.safe--;
      if (p.delay) p.delay--;
      if (p.cd) p.cd--;
      if (p.buff) p.buff--;
      p.a = i.a;
      if (i.q) {
        this.charge(p);
        i.q = false;
      }
      for (const d of this.drops)
        if (!d.wait && dist(p, d) < 39) {
          p.g = p.slot = d.g;
          p.ammo = ammo[d.g];
          d.wait = d.g >= 4 ? (this.mode ? 180 : 500) : 155;
          this.events.push(["get", p.x, p.y, p.g, p.id]);
        }
      if (i.e) {
        p.g = p.g ? 0 : p.ammo ? p.slot : 0;
        i.e = false;
      }
      move(p, i, this.l);
      if (p.y > H + 20) {
        p.safe = 0;
        this.hurt(p, -1, 999, 0, 0);
        continue;
      }
      if (i.f && !p.delay) {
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
            if (this.l.solid(x, y) || x < 0 || x >= W || y < 0 || y >= H) break;
            const target = this.ps.find(
              (o) =>
                o !== p &&
                o.online &&
                !o.dead &&
                Math.hypot(o.x - x, o.y - y) < 21,
            );
            if (target) {
              if (!(target.power === 1 && target.buff))
                this.hurt(target, p.id, 85, 16 * v, 16 * w);
              break;
            }
          }
          this.events.push(["ray", p.x, p.y, x, y]);
        } else
          for (let k of g === 2
            ? [-0.21, -0.14, -0.07, 0, 0.07, 0.14, 0.21]
            : [0]) {
            this.shots.push({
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
        p.delay = delays[g];
        p.v -= v * (g ? 7 : 1);
        p.w -= w * (g ? 6 : 1);
        if (g && !--p.ammo) p.g = 0;
      }
    }
    this.shots = this.shots.filter((s) => {
      const n = Math.ceil(Math.hypot(s.v, s.w) / 3);
      for (let k = 0; k < n; k++) {
        s.x += s.v / n;
        s.y += s.w / n;
        if (s.x < 0 || s.x >= W || s.y < 0 || s.y > H) return false;
        const wall = this.l.solid(s.x, s.y);
        const p = wall
          ? null
          : this.ps.find(
              (o) => o.online && !o.dead && o.id !== s.id && dist(o, s) < 22,
            );
        if (wall || p) {
          if (p && p.power === 1 && p.buff && s.bounce < 2) {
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
          else if (p)
            this.hurt(
              p,
              s.id,
              s.g === 2 ? 17 : 14,
              s.v * (s.g ? 0.11 : 0.035),
              s.w * (s.g ? 0.11 : 0.035),
            );
          else this.events.push(["dust", s.x, s.y]);
          return false;
        }
      }
      return --s.life > 0;
    });
    if (this.t >= 4200 || this.ps.some((p) => p.k >= 15)) this.phase = 2;
  }
  state() {
    return {
      fields: this.fields,
      drops: this.drops,
      ps: this.ps,
      shots: this.shots,
      t: this.t,
      phase: this.phase,
      host: this.host,
      mode: this.mode,
      rev: this.l.rev,
    };
  }
}
