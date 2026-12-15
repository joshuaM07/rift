import type { Game, Input, Pilot } from "./game.ts";

const names = ["Miso", "Hex", "Toast", "Boba", "Zip", "Gizmo", "Pip"];
export const botName = (index: number) => "AI " + names[index];
const range = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (n: number) => Math.max(-1, Math.min(n, 1));

// Think less frequently than physics. Each bot can only supply pilot controls.
export class Brain {
  target = 0;
  next = 0;
  intent: Input = { d: 0, a: 0, j: false, f: false, q: false, e: false, n: 0 };
  decide(g: Game, p: Pilot, level: number): Input {
    const t = g.t;
    if (t < this.next) return { ...this.intent, q: false, e: false };
    const period = [6, 4, 2][level];
    this.next = t + period;
    const phase = t + (p.id % 100) * 71;
    const zig = Math.sin(phase / 11) > 0 ? 1 : -1;
    const nearest = g.ps
      .filter((o) => o !== p && o.online && !o.dead)
      .map((o) => {
        const distance = range(p, o);
        return {
          o,
          distance,
          rank: distance + (o.safe ? 180 : 0) - (o.id === this.target ? 80 : 0),
        };
      })
      .sort((a, b) => a.rank - b.rank)[0];
    this.target = nearest?.o.id || 0;
    const enemy = nearest?.o,
      r = nearest?.distance ?? 2000;
    const pickup = g.drops
      .filter(
        (b) =>
          !b.wait &&
          p.g < 4 &&
          range(b, p) < (b.g >= 4 ? 690 : 230) &&
          (!p.ammo || b.g >= 4 || (p.g === 0 && r > 200)),
      )
      .sort((a, b) => b.g - a.g || range(p, a) - range(p, b))[0];
    const hazard = g.fields.find((b) => range(p, b) < (b.g === 4 ? 330 : 260));
    const goal = pickup || enemy || { x: 800, y: 260 };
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
    if (!pickup && enemy && !blocked && r < 300) {
      const desired = p.g === 2 ? 65 : 185;
      dx = (r - desired) * Math.sign(dx || 1) + zig * 70;
      dy -= 45 + Math.cos(phase / 15) * 50;
    }
    if (blocked && !pickup && dy < 80) dy = Math.min(dy, -120);
    if (!g.l.clear(p.x + Math.sign(dx) * 26, p.y)) dy = -140;
    if (!g.l.clear(p.x, p.y - 26) && dy < 0) dx = zig * 145;
    if (hazard) {
      dx = (p.x < hazard.x ? -1 : 1) * 400;
      if (p.x < 100 || p.x > 1500) dx = 800 - p.x;
      dy = -160;
    }
    if (p.y > 690 && !grounded) {
      dy = -300;
      dx = p.x < 800 ? 150 - p.x : 1450 - p.x;
    }
    const jump =
      p.fuel >= 2 &&
      ((dy < -28 && p.w > -13) || p.w > 10 || (!grounded && p.y > 650));
    const thrust = jump && (!grounded || p.fuel > 20 || !!hazard);
    const lead =
      (p.g === 3 ? 0 : Math.min(9, r / (p.g === 1 || p.g >= 4 ? 32 : 76))) *
      [0.24, 0.59, 0.85][level];
    const error = [0.23, 0.115, 0.046][level] * Math.sin(phase * 0.22);
    const aim = enemy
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
      p.power === 0 &&
      (!!hazard || (blocked && Math.abs(dx) > 110) || p.y > 740);
    const power =
      !p.cd &&
      (blink ||
        (p.power === 1 && danger) ||
        (p.power === 2 && (p.fuel < 35 || !!hazard)));
    const fire =
      !!enemy &&
      !swap &&
      !blink &&
      !enemy.safe &&
      p.safe < 26 &&
      r < [490, 660, 850][level] &&
      (!blocked || (explosive && wall > 100)) &&
      (!explosive || r > 95) &&
      phase % 32 < [15, 23, 30][level];
    this.intent = {
      n: t,
      d: clamp((dx - p.v * 3) / 55),
      j: thrust,
      a: blink ? Math.atan2(dy, dx) : aim,
      f: fire,
      q: power,
      e: swap,
    };
    return { ...this.intent };
  }
}
