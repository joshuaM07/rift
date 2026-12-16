import type { Land, Pilot } from "./game.ts";
import { lifts } from "./station.ts";
import { vents } from "./world.ts";
type C = CanvasRenderingContext2D;
type Flake = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  z: number;
  phase: number;
};
type Gust = { x: number; y: number; r: number; age: number };
const field: Flake[] = [];
const waves: Gust[] = [];
export function shock(x: number, y: number, r: number) {
  if (waves.length >= 8) waves.shift();
  waves.push({ x, y, r: r * 2.25, age: 0 });
}
export function clearWeather() {
  field.length = waves.length = 0;
}
function wind(x: number, y: number) {
  let force = 0;
  for (const g of waves) {
    const d = Math.hypot(x - g.x, y - g.y);
    const envelope = Math.max(0, 1 - Math.abs(d - g.age * g.r * 2) / 95);
    force += Math.sign(x - g.x) * envelope * (1 - g.age) * 3;
  }
  return force;
}
// Advect a fixed pool in world space. Depth changes the screen displacement
// without changing the location used for the wind and jet wash calculations.
export function weather(
  c: C,
  l: Land,
  ps: Pilot[],
  x: number,
  y: number,
  w: number,
  h: number,
  t: number,
  dt: number,
) {
  const width = w + 200,
    height = h + 200;
  const count = Math.min(126, Math.floor((w * h) / 8700));
  const pilots = ps.filter(
    (p) =>
      p.online &&
      !p.dead &&
      (p.jet || p.dashTime || Math.abs(p.v) > 10) &&
      Math.abs(p.x - x) < width / 2 + 180 &&
      Math.abs(p.y - y) < height / 2 + 180,
  );
  for (let i = waves.length - 1; i >= 0; i--)
    if ((waves[i].age += dt * 1.38) > 1) waves.splice(i, 1);
  while (field.length < count) {
    const i = field.length;
    field.push({
      x: x + width * (((i * 0.61803) % 1) - 0.5),
      y: y + height * (((i * 0.38197 * i) % 1) - 0.5),
      vx: 0,
      vy: 0,
      r: 1 + (i % 4),
      z: 0.81 + (i % 7) * 0.052,
      phase: i * 7.4,
    });
  }
  const friction = Math.exp(-dt * 3.1);
  for (let i = 0; i < count; i++) {
    const p = field[i];
    if (Math.abs(p.x - x) > width / 2 || Math.abs(p.y - y) > height / 2) {
      p.x = x + ((((p.x - x + width / 2) % width) + width) % width) - width / 2;
      p.y =
        y +
        ((((p.y - y + height / 2) % height) + height) % height) -
        height / 2;
      p.vx = p.vy = 0;
    }
    const ice = !l.arena && p.x > 9250 && p.y < 1700,
      ember = !l.arena && p.y >= 3460,
      cave = !l.arena && p.y > 1700,
      leaf = !l.arena && p.y < 1700 && p.x < 3600;
    const sway = Math.sin(t * 0.0015 + p.phase);
    p.vx *= friction;
    p.vy *= friction;
    for (const [u, top, bottom] of l.arena ? lifts : vents)
      if (Math.abs(u - p.x) < 80 && p.y > top && p.y < bottom)
        p.vy -= 1650 * dt;
    for (const pilot of pilots) {
      const dx = p.x - pilot.x,
        dy = p.y - pilot.y;
      if (Math.abs(dx) > 96 || Math.abs(dy) > 155) continue;
      const f = dt * Math.max(0, 1 - Math.hypot(dx, dy * 0.6) / 96);
      if (pilot.jet && dy > 0) {
        p.vx += dx * 19 * f;
        p.vy += 2050 * f;
      } else p.vx += pilot.v * 64 * f;
    }
    for (const g of waves) {
      const dx = p.x - g.x,
        dy = p.y - g.y,
        d = Math.hypot(dx, dy) || 1;
      const push =
        Math.max(0, 1 - Math.abs(d - g.age * g.r * 2) / 95) *
        dt *
        3200 *
        (1 - g.age);
      p.vx += (dx / d) * push;
      p.vy += (dy / d) * push;
    }
    p.x += dt * (p.vx + 20 * sway + (ice ? 72 : leaf ? 38 : 10));
    p.y +=
      dt *
      (p.vy +
        (l.arena ? 6 : ember ? -93 : cave ? -17 : ice ? 75 : 29) +
        sway * 11);
    const sx = x + (p.x - x) * p.z,
      sy = y + (p.y - y) * p.z;
    if (l.solid(sx, sy)) continue;
    const r = p.r * p.z;
    c.fillStyle = l.arena
      ? "#c8eaff99"
      : ice
        ? "#ffffffbf"
        : ember
          ? "#ffb250da"
          : cave
            ? "#58ffefab"
            : leaf
              ? i % 3
                ? "#95db60b0"
                : "#ffe460bf"
              : "#ffc575a6";
    if (leaf && r > 2) {
      c.beginPath();
      c.moveTo(sx - r, sy);
      c.quadraticCurveTo(sx, sy - r, sx + 2 * r, sy + sway * r * 2);
      c.quadraticCurveTo(sx, sy + r, sx - r, sy);
      c.fill();
    } else
      c.fillRect(
        sx,
        sy,
        r * 0.75 + Math.min(8, Math.abs(p.vx) * 0.018),
        r + Math.min(10, Math.abs(p.vy) * 0.02),
      );
  }
  // Bend only grass rooted in a surviving surface. The stem sways from
  // the same pressure front as the particles, and returns to rest.
  if (l.arena || x - w / 2 > 2080 || y - h / 2 > 1680) return;
  const left = Math.max(0, Math.floor((x - w / 2) / 28) * 28);
  for (let u = left; u < Math.min(2080, x + w / 2); u += 28) {
    for (
      let v = Math.max(0, Math.floor((y - h / 2) / 16) * 16);
      v < Math.min(1680, y + h / 2 + 36);
      v += 16
    ) {
      if (!l.solid(u, v) || l.solid(u, v - 16)) continue;
      let base = v;
      while (l.solid(u, base - 4)) base -= 4;
      let bend = 0.24 * Math.sin(t * 0.003 + u * 0.03) + wind(u, base);
      for (const p of pilots)
        if (Math.abs(p.x - u) < 94 && Math.abs(base - p.y) < 135)
          bend += (u - p.x) * 0.019;
      for (let j = -1; j <= 1; j++) {
        const a = j * 0.59 + Math.max(-1.1, Math.min(1.1, bend)),
          len = 13 + 7 * Math.sin(u * 9 + j * 4);
        c.fillStyle = j === 0 ? "#bdf665" : "#4fc656";
        c.beginPath();
        c.moveTo(u - 3, base + 3);
        c.quadraticCurveTo(
          u - 2,
          base - 7,
          u + Math.sin(a) * len,
          base - Math.cos(a) * len,
        );
        c.lineTo(u + 3, base + 3);
        c.fill();
      }
    }
  }
}
