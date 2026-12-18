import {Mode} from "./modes.ts";
import {ringSize} from "./frontiers.ts";
import { coils, phase as coilPhase } from "./station.ts";
import { beacon } from "./rush.ts";
import { W, H } from "./world.ts";
import type { Game, Input, Pilot } from "./game.ts";

const names = ["Miso", "Hex", "Toast", "Boba", "Zip", "Gizmo", "Pip"];
export const botName = (index: number) => "AI " + names[index];
const range = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (n: number) => Math.max(-1, Math.min(n, 1));

// Think less frequently than physics. Each bot can only supply pilot controls.
export class Brain {
  route = { x: 0, y: 0 };
  replan = 0;
  target = 0;
  aimAt = 0;
  next = 0;
  intent: Input = { d: 0, a: 0, j: false, f: false, q: false, e: false, n: 0 };
  decide(g: Game, p: Pilot, level: number): Input {
    const t = g.t;
    if (t < this.next)
      return { ...this.intent, q: false, e: false, dash: false };
    const period = [8, 6, 4][level];
    this.next = t + period;
    const phase = t + (p.id % 100) * 71;
    const zig = Math.sin(phase / 11) > 0 ? 1 : -1;
    const nearest = g.ps
      .filter((o) => o !== p && (p.team < 0 || o.team !== p.team) && o.online && !o.dead && !o.safe && !(o.power===3 && o.buff))
      .map((o) => {
        const distance = range(p, o);
        return {
          o,
          distance,
          rank:
            distance -
            (o.id === g.crown ? 350 : 0) +
            (g.ps.some(other => other !== p && other.bot && !other.dead &&
              g.brains.get(other.id)?.target === o.id) ? 280 : 0) -
            (o.id === this.target ? 80 : 0),
        };
      })
      .filter(({ distance }) => distance < [900, 1250, 1700][level])
      .sort((a, b) => a.rank - b.rank)[0];
    if (nearest?.o.id !== this.target || p.safe)
      this.aimAt = t + [16, 10, 5][level];
    this.target = nearest?.o.id || 0;
    const echo=g.hazards.find(h=>h.kind==="echo" && h.id===nearest?.o.id && g.l.visible(p,h));
    const enemy = echo && nearest ? {...nearest.o,x:echo.x,y:echo.y,v:echo.arg*7,w:0} : nearest?.o,
      r = enemy ? range(p,enemy) : 2000;
    const pickup = g.drops
      .filter(
        (b) =>
          !b.wait &&
          b.g !== 6 &&
          p.g < 4 &&
          range(b, p) < (b.g >= 4 ? 690 : 230) &&
          g.l.visible(p, b) &&
          (!p.ammo || b.g >= 4 || (p.g === 0 && r > 200)),
      )
      .sort((a, b) => b.g - a.g || range(p, a) - range(p, b))[0];
    const hazard = (
      g.arena===1
        ? coils.find(
            ([x, y], i) =>
              coilPhase(t, i) >= 144 && Math.hypot(p.x - x, p.y - y) < 240,
          )
        : null
    )?.[0];
    const threat = g.titan?.marks.find(m=>range(p,m)<125) ||
      g.fuses.map((f) => g.shards[f.index]).find((s) => range(s, p) < 145) ||
      g.fields.find((b) => range(p, b) < (b.g === 4 ? 330 : 260));
    const home = g.bases[p.team], away = g.bases[1-p.team];
    const squad = home ? g.ps.filter(o=>o.team===p.team && o.bot) : [];
    const guard = squad.length > 1 && squad[0] === p;
    const defend = home && (guard || (t-home.hit < 50 && range(p,home)<850));
    const siegeGoal = defend ? enemy && range(enemy,home)<600 ? enemy :
      {x:home.x+Math.sin(phase/50)*160,y:home.y-45} : away;
    const order = g.orders.get(p.team);
    const rally = order && order.until > t && !(guard && t-home.hit < 60) ? order : null;
    const flag=g.flags[1-p.team];
    const objective = (g.mode===Mode.Hunt&&!rally?(g.mana||g.titan||beacon(t,g.arena)):null)||(g.mana&&range(g.mana,p)<1200?g.mana:null)|| (g.mode===Mode.LastStanding&&range(p,{x:5760,y:2304})>ringSize(t)-450?{x:5760,y:2304}:null)|| (flag?.carrier===p.id?g.flags[p.team]:null)||rally||flag || siegeGoal || (g.mode === Mode.Rush ? beacon(t, g.arena)
      : g.core?.carrier === p.id ? g.core.exit : g.core);
    // Patrol locally when no opponents are nearby.
    const patrol = Math.sin(phase / 85) > 0 ? 1 : -1;
    const goal = objective || pickup || enemy || {
      x: Math.max(90, Math.min(W - 90, p.x + patrol * 210)),
      y: p.y + Math.sin(phase / 34) * 88,
    };
    let dx = goal.x - p.x,
      dy = goal.y - p.y;
    let wall = r;
    if (enemy) {
      for (let n = 4; n < r; n += 4)
        if (
          g.l.solid(
            p.x + ((enemy.x - p.x) * n) / r,
            p.y + ((enemy.y - p.y) * n) / r,
          )
        ) {
          wall = n;
          break;
        }
    }
    const blocked = wall < r;
    const grounded = !g.l.clear(p.x, p.y + 3);
    if (!objective && !pickup && enemy && !blocked && r < 300) {
      const desired = p.g === 2 ? 110 : 255;
      dx = (r - desired) * Math.sign(dx || 1) + zig * 70;
      dy -= 45 + Math.cos(phase / 15) * 50;
    }
    if (
      (objective ? !g.l.visible(p, objective) : blocked) &&
      range(p, goal) > 140
    ) {
      if (t >= this.replan || range(this.route, p) < 36) {
        this.route = waypoint(g, p, goal);
        this.replan = t + 15;
      }
      dx = this.route.x - p.x;
      dy = this.route.y - p.y;
    }
    if (dy < 40 && !g.l.clear(p.x + Math.sign(dx) * 26, p.y)) dy = -140;
    if (!g.l.clear(p.x, p.y - 26) && dy < 0) dx = zig * 145;
    if (hazard !== undefined || threat) {
      dx = (p.x < (hazard ?? threat!.x) ? -1 : 1) * 400;
      if (p.x < 100 || p.x > W - 100) dx = W / 2 - p.x;
      dy = -160;
    }
    if (p.y > H - 190 && !grounded) {
      dy = -300;
      dx = zig * 190;
    }
    const jump =
      p.fuel >= 2 &&
      ((dy < -28 && p.w > -13) ||
        (p.w > 10 && dy < 45) ||
        (!grounded && p.y > H - 200));
    const thrust = jump && (!grounded || p.fuel > 20 || !!hazard || !!threat);
    const lead =
      (p.g === 3 ? 0 : Math.min(9, r / (p.g === 1 || p.g >= 4 ? 32 : 76))) *
      [0.15, 0.4, 0.75][level];
    const error = [0.31, 0.18, 0.075][level] * Math.sin(phase * 0.22);
    const trap =
      level > 0 &&
      enemy &&
      r < 610 &&
      !blocked &&
      g.shards.find(
        (s, i) =>
          range(enemy, s) < 88 &&
          range(p, s) > 210 &&
          !g.spent.includes(i) &&
          g.l.visible(p, s),
      );
    const aim = trap
      ? Math.atan2(trap.y - p.y, trap.x - p.x)
      : enemy
        ? Math.atan2(
            enemy.y - p.y + enemy.w * lead,
            enemy.x - p.x + enemy.v * lead,
          ) + error
        : 0;
    const explosive = p.g === 1 || p.g >= 4;
    const needExplosive = blocked && wall > 115 && r < 650;
    const swap =
      !!p.ammo &&
      (p.g === 0
        ? p.slot === 1
          ? needExplosive || (r > 250 && r < 525)
          : p.slot === 2
            ? r < 220
            : p.slot === 3 || wall > 135
        : explosive
          ? wall < 100
          : p.g === 2 && r > 270);
    const danger = g.shots.some(
      (s) =>
        s.id !== p.id &&
        range(s, p) < 190 &&
        (p.x - s.x) * s.v + (p.y - s.y) * s.w > 0,
    );
    const blink =
      !p.cd &&
      p.power === 0 &&
      (!!hazard ||
        !!threat ||
        (blocked && Math.abs(dx) > 110) ||
        p.y > H - 180);
    const power =
      !p.cd &&
      (blink ||
        (p.power === 1 && danger) ||
        (p.power === 2 && (p.fuel < 35 || !!hazard || !!threat)));
    const fire =
      !!enemy &&
      !swap &&
      !blink &&
      !enemy.safe &&
      !p.safe && t >= this.aimAt &&
      r < [340, 490, 710][level] &&
      (!blocked || (explosive && wall > 100)) &&
      (!explosive || r > 95) &&
      phase % 48 < [8, 16, 28][level];
    const assault = away && !defend && !blink && !swap && range(p,away)<440 &&
      g.l.visible(p,away) && (!enemy || r>160);
    const hunt = g.titan && !blink && !swap && !threat && !p.safe &&
      range(p,g.titan)<550 && (!enemy || r>210) && g.l.visible(p,g.titan) ? g.titan : null;
    this.intent = {
      n: t,
      dash:
        level > 0 &&
        !p.dashCd &&
        (!!hazard || !!threat || (level === 2 && !!enemy && !blocked && r > 510 && Math.abs(dx) > 300)),
      d: clamp((dx - p.v * 3) / 55),
      j: thrust,
      dive: !thrust && dy > 72 && p.y < H - 320,
      a: hunt ? Math.atan2(hunt.y-p.y,hunt.x-p.x) : assault ? Math.atan2(away.y-p.y,away.x-p.x) : blink ? Math.atan2(dy, dx) : aim,
      f: hunt ? phase % 32 < 18 : assault ? phase % 36 < 22 && !p.safe : fire,
      q: power,
      e: swap,
    };
    return { ...this.intent };
  }
}
// Search a coarse navigation grid only when a target is behind cover.
// Replan against the current occupancy so fresh tunnels become routes.
function waypoint(g: Game, p: Pilot, goal: { x: number; y: number }) {
  const stride = W / 64,
    total = (stride * H) / 64;
  const cell = (x: number, y: number) =>
    Math.floor(x / 64) + Math.floor(y / 64) * stride;
  const point = (i: number) => ({
    x: (i % stride) * 64 + 32,
    y: Math.floor(i / stride) * 64 + 32,
  });
  const from = cell(p.x, p.y);
  if (from < 0 || from >= total) return goal;
  const prev = new Int16Array(total).fill(-1),
    queue = new Int16Array(total);
  let head = 0,
    tail = 1,
    best = from,
    score = Infinity;
  queue[0] = from;
  prev[from] = from;
  while (head < tail) {
    const k = queue[head++],
      a = point(k);
    const d = range(a, goal);
    if (d < score) {
      best = k;
      score = d;
    }
    if (score < 58) break;
    for (const off of [1, -1, stride, -stride]) {
      const i = k + off;
      if (i < 0 || i >= total || prev[i] !== -1) continue;
      const b = point(i);
      if (
        Math.abs(a.x - b.x) > 64 ||
        !g.l.clear(b.x, b.y) ||
        !g.l.clear((a.x + b.x) / 2, (a.y + b.y) / 2)
      )
        continue;
      prev[i] = k;
      queue[tail++] = i;
    }
  }
  if (best === from) return goal;
  while (prev[best] !== from && range(point(best), p) > 130) best = prev[best];
  return point(best);
}
