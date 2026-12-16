import type { Land } from "./game.ts";
type C = CanvasRenderingContext2D;
const hash = (i: number) => Math.abs(Math.sin(i * 125.83 + 4) * 23782) % 1;
// Bake turbulent smoke lobes once. In motion only their positions, tint
// selection, scale and opacity change.
const puffs = new Map<string, HTMLCanvasElement>();
function puff(c: C, ink: string, x: number, y: number, size: number) {
  if (size < 0.5) return;
  let stamp = puffs.get(ink);
  if (!stamp) {
    stamp = document.createElement("canvas");
    stamp.width = stamp.height = 128;
    const b = stamp.getContext("2d")!;
    for (let k = 0; k < 13; k++) {
      const r = k ? 18 + hash(k) * 15 : 53,
        a = k * 2.4;
      const x = 64 + (k ? Math.cos(a) * 30 : 0),
        y = 64 + (k ? Math.sin(a) * 30 : 0);
      const g = b.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, ink + "dc");
      g.addColorStop(0.56, ink + "a1");
      g.addColorStop(1, ink + "00");
      b.fillStyle = g;
      b.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    puffs.set(ink, stamp);
  }
  c.drawImage(stamp, x - size, y - size, size * 2, size * 2);
}
function streak(
  c: C,
  x: number,
  y: number,
  a: number,
  length: number,
  width: number,
  ink: string,
) {
  const dx = Math.cos(a),
    dy = Math.sin(a);
  c.fillStyle = ink;
  c.beginPath();
  c.moveTo(x - dy * width, y + dx * width);
  c.lineTo(x + dx * length, y + dy * length);
  c.lineTo(x + dy * width, y - dx * width);
  c.fill();
}
export function detonate(
  c: C,
  r: number,
  u: number,
  low: boolean,
  dim: boolean,
) {
  const voided = r === 142,
    nova = r > 180,
    heat = voided ? "#b56aff" : "#ff7131",
    core = voided ? "#ffd5ff" : "#fff293";
  const spread = 1 - (1 - u) ** 4,
    reach = spread * r;
  const opacity = c.globalAlpha;
  c.save();
  if (voided) {
    // A shrinking lens draws broken arcs and fragments inward.
    c.rotate(u * 3);
    for (let i = 0; i < (low ? 4 : 12); i++) {
      c.rotate(2.4);
      const radius = r * (1 - u) ** 2 * (0.45 + hash(i));
      c.lineWidth = 2 + hash(i + 3) * 5;
      c.strokeStyle = i % 2 ? core : heat;
      c.beginPath();
      c.arc(0, 0, radius, 0, 0.25 + hash(i) * 1.5);
      c.stroke();
      streak(c, radius, 0, 2.8, 47 * (1 - u), 4, "#9f81ff");
    }
    const size = r * (1 - u) * 0.52;
    puff(c, "#7d20ff", 0, 0, size * 1.75);
    c.fillStyle = "#0a051b";
    c.beginPath();
    c.arc(0, 0, size * 0.76, 0, 7);
    c.fill();
    c.strokeStyle = core;
    c.lineWidth = 4;
    c.stroke();
    c.scale(1, 0.27);
    for (let k = 0; k < 8; k++) {
      c.strokeStyle = k % 2 ? "#ff9bf9" : "#8a3fff";
      c.lineWidth = 3;
      c.beginPath();
      c.arc(0, 0, size * (1 + k * 0.21), k + u * 6, k + u * 6 + 3);
      c.stroke();
    }
    c.restore();
    return;
  }
  // A thin pressure front precedes the slower rolling dust.
  if (u < 0.52) {
    c.globalAlpha = opacity * (1 - u / 0.52);
    c.lineWidth = 2 + 7 * (1 - u / 0.52);
    c.strokeStyle = dim ? "#db945c" : "#fff2ba";
    c.beginPath();
    c.ellipse(0, 0, reach * 1.46, reach * 1.27, 0, 0, 7);
    c.stroke();
    for (let i = 0; i < (low ? 8 : 24); i++) {
      const a = i * 2.4;
      streak(
        c,
        Math.cos(a) * reach * 0.5,
        Math.sin(a) * reach * 0.5,
        a,
        reach * (0.35 + hash(i)),
        (1 - u) * 6,
        i % 3 ? heat : core,
      );
    }
  }
  c.globalAlpha = opacity * 0.78;
  for (let i = 0; i < (low ? 6 : 16); i++) {
    const a = i * 2.4,
      d = reach * (0.45 + 0.43 * hash(i));
    const x = Math.cos(a) * d,
      y = Math.sin(a) * d - u * u * r * (0.52 + hash(i + 4));
    const z = r * (0.24 + 0.19 * hash(i + 2)) * (0.38 + u);
    puff(c, i % 2 ? "#382239" : "#613348", x, y, z);
    if (u < 0.67) {
      c.globalAlpha = opacity * (1 - (u / 0.67) ** 2);
      puff(c, i % 2 ? "#ff4220" : heat, x * 0.91, y * 0.85, z * 0.85);
      c.globalAlpha = opacity * 0.78;
    }
  }
  if (nova) {
    const top = -r * u * 1.55;
    for (let i = 0; i < 7; i++)
      puff(
        c,
        i % 2 ? heat : "#b53626",
        Math.sin(i + u * 8) * 18,
        (top * i) / 7,
        reach * 0.33,
      );
    for (let i = -6; i <= 6; i++) {
      const x = i * reach * 0.18,
        y = top + reach * 0.009 * i * i;
      puff(
        c,
        u < 0.45 ? heat : "#582839",
        x,
        y,
        reach * (0.28 + hash(i) * 0.15),
      );
      puff(c, u < 0.54 ? core : "#df5023", x, y + reach * 0.09, reach * 0.21);
    }
  }
  c.globalAlpha = opacity * (1 - u);
  if (!dim) c.globalCompositeOperation = "lighter";
  puff(c, heat, 0, -r * u * 0.22, reach * 0.98);
  puff(c, core, 0, -r * u * 0.26, r * (0.1 + 0.56 * spread) * (1 - u));
  c.globalAlpha = opacity;
  for (let i = 0; i < (low ? 12 : 42); i++) {
    const a = i * 2.4,
      d = r * Math.sqrt(u) * (0.75 + hash(i + 1) * 1.34);
    streak(
      c,
      Math.cos(a) * d,
      Math.sin(a) * d + r * u * u * 0.7,
      a + Math.PI - u * Math.cos(a),
      2 + hash(i) * 29 * (1 - u),
      1 + hash(i + 6) * 2,
      i % 3 ? core : heat,
    );
  }
  c.restore();
}
export function material(l: Land, x: number, y: number) {
  if (l.arena) return "steel";
  if (y > 3460) return "ember";
  if (y > 1700) return "quartz";
  if (x > 9250) return "ice";
  if (x > 2100 && x < 3550 && y < 1220) return "timber";
  return x < 3620 ? "earth" : "sand";
}
export const inks = {
  steel: ["#99bbec", "#ffbc45"],
  ember: ["#702745", "#ff6736"],
  quartz: ["#6650b4", "#85f6ff"],
  ice: ["#7acdf9", "#ecffff"],
  timber: ["#804024", "#eea95b"],
  earth: ["#80513c", "#b9cf5d"],
  sand: ["#b45537", "#ffb06a"],
};
export function spray(
  c: C,
  l: Land,
  x: number,
  y: number,
  u: number,
  landing: boolean,
  low: boolean,
) {
  const kind = material(l, x, y),
    [dark, bright] = inks[kind];
  const metal = kind === "steel",
    hard = metal || kind === "ice" || kind === "quartz";
  const d = Math.sqrt(u) * (landing ? 58 : 40);
  const nx = Number(l.solid(x - 5, y)) - Number(l.solid(x + 5, y)),
    ny = Number(l.solid(x, y - 5)) - Number(l.solid(x, y + 5));
  const angle = landing || (!nx && !ny) ? -Math.PI / 2 : Math.atan2(ny, nx);
  for (let i = 0; i < (low ? 5 : 13); i++) {
    const a = angle + (hash(i + x) - 0.5) * 3.1,
      r = d * (0.4 + hash(i + 3));
    const px = Math.cos(a) * r,
      py = Math.sin(a) * r * (landing ? 0.44 : 1) + u * u * 19;
    if (i % 4 === 0 && !hard) puff(c, dark, px * 0.62, py * 0.5, 6 + u * 11);
    streak(
      c,
      px,
      py,
      a + Math.PI,
      metal ? 18 : hard ? 10 : 5,
      metal ? 1.1 : 1 + hash(i) * 2.6,
      i % 3 ? bright : dark,
    );
  }
}
