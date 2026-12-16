import { material, inks } from "./spectacle.ts";
import type { Land, Pilot } from "./game.ts";
type C = CanvasRenderingContext2D;
type Chip = {
  x: number;
  y: number;
  v: number;
  w: number;
  size: number;
  age: number;
  angle: number;
  color: string;
  kind: ReturnType<typeof material>;
};
const chips: Chip[] = [];
export function resetChips() {
  chips.length = 0;
}
export function fracture(l: Land, x: number, y: number, r: number) {
  const count = r > 110 ? 50 : 26;
  for (let i = 0; i < count; i++) {
    const a = 2.4 * i,
      d = r * Math.sqrt((i + 0.5) / count),
      dx = Math.cos(a),
      dy = Math.sin(a);
    const px = x + d * dx,
      py = y + d * dy;
    if (!l.solid(px, py)) continue;
    const kind = material(l, px, py);
    const color = inks[kind][i % 4 === 0 ? 1 : 0];
    chips.push({
      x: px,
      y: py,
      v: dx * (180 + 2 * d),
      w: dy * 230 - 330,
      size: 4 + (i % 10),
      age: 0,
      angle: a,
      color,
      kind,
    });
  }
  if (chips.length > 110) chips.splice(0, chips.length - 110);
}
export function fragments(c: C, l: Land, dt: number) {
  const steps = Math.ceil(dt / 0.008);
  for (let j = chips.length - 1; j >= 0; j--) {
    const p = chips[j];
    p.age += dt;
    if (p.age > 1.4) {
      chips.splice(j, 1);
      continue;
    }
    for (let i = 0; i < steps; i++) {
      const h = dt / steps;
      p.w += 940 * h;
      if (l.solid(p.x + p.v * h, p.y)) p.v *= -0.46;
      else p.x += p.v * h;
      if (l.solid(p.x, p.y + p.w * h)) {
        p.w *= -0.43;
        p.v *= 0.77;
      } else p.y += p.w * h;
      p.angle += h * p.v * 0.035;
    }
    c.save();
    c.translate(p.x, p.y);
    c.rotate(p.angle);
    const s = p.size * Math.min(1, (1.4 - p.age) * 2.4);
    c.scale(s, s);
    if (p.kind === "steel" || p.kind === "timber") {
      c.scale(1.25, 0.43);
      c.fillStyle = p.color;
      c.fillRect(-1, -1, 2, 2);
      c.fillStyle = "#19142d";
      c.fillRect(-1, 0.25, 2, 0.72);
      c.fillStyle = p.kind === "steel" ? "#73ffff" : "#ffc175";
      c.fillRect(-0.85, -0.9, 1.35, 0.26);
      c.restore();
      continue;
    }
    if (p.kind === "ice" || p.kind === "quartz") c.scale(0.47, 1.46);

    c.fillStyle = "#201836";
    c.beginPath();
    c.moveTo(-1, 0);
    c.lineTo(-0.2, -0.9);
    c.lineTo(0.9, -0.2);
    c.lineTo(0.35, 0.75);
    c.fill();
    c.fillStyle = p.color;
    c.beginPath();
    c.moveTo(-1, 0);
    c.lineTo(-0.2, -0.9);
    c.lineTo(0.9, -0.2);
    c.fill();
    c.fillStyle = "#fff7d6";
    c.fillRect(-0.33, -0.72, 0.5, 0.12);
    c.restore();
  }
}
// Reuse the light falloff across shots, jet trails and blast radii.
const lights = new Map<string, HTMLCanvasElement>();
export function glow(c: C, x: number, y: number, r: number, color: string) {
  let light = lights.get(color);
  if (!light) {
    light = document.createElement("canvas");
    light.width = light.height = 192;
    const pen = light.getContext("2d")!;
    const g = pen.createRadialGradient(96, 96, 0, 96, 96, 96);
    g.addColorStop(0, color);
    g.addColorStop(1, color.slice(0, 7) + "00");
    pen.fillStyle = g;
    pen.fillRect(0, 0, 192, 192);
    if (lights.size >= 32) lights.delete(lights.keys().next().value!);
    lights.set(color, light);
  }
  c.drawImage(light, x - r, y - r, r * 2, r * 2);
}
// Cast against current terrain so new holes pass the beam immediately.
export function lamp(c: C, l: Land, p: Pilot) {
  const depth = Math.min(1, (p.y - 1420) / 370);
  if (depth <= 0 || p.dead) return;
  c.save();
  c.globalCompositeOperation = "lighter";
  c.globalAlpha = depth;
  glow(c, p.x, p.y, 150, "#558ede50");
  c.beginPath();
  c.moveTo(p.x, p.y);
  for (let i = -32; i <= 32; i++) {
    const a = p.a + i * 0.011,
      dx = Math.cos(a),
      dy = Math.sin(a);
    let d = 12;
    while (d < 440 && !l.solid(p.x + dx * d, p.y + dy * d)) d += 6;
    c.lineTo(p.x + dx * (d + 7), p.y + dy * (d + 7));
  }
  c.closePath();
  c.clip();
  glow(c, p.x, p.y, 465, "#89dbff59");
  c.restore();
}
