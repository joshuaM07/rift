import { coils, phase } from "./station.ts";
type C = CanvasRenderingContext2D;
const tau = Math.PI * 2;
function light(c: C, x: number, y: number, r: number, ink: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, ink);
  g.addColorStop(1, ink.slice(0, 7) + "00");
  c.fillStyle = g;
  c.fillRect(x - r, y - r, 2 * r, 2 * r);
}
export function orbit(
  c: C,
  x: number,
  y: number,
  w: number,
  h: number,
  t: number,
  low: boolean,
) {
  c.save();
  const sky = c.createLinearGradient(0, 0, w * 0.25, h);
  sky.addColorStop(0, "#080e28");
  sky.addColorStop(0.47, "#2c245e");
  sky.addColorStop(1, "#6e3165");
  c.fillStyle = sky;
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < (low ? 70 : 300); i++) {
    const z = 0.012 + (i % 9) * 0.009,
      u = (((i * 779.7 - x * z) % (w + 5)) + w + 5) % (w + 5),
      v = (((i * i * 131.8 - y * z) % (h + 5)) + h + 5) % (h + 5);
    c.fillStyle = i % 5 ? "#a8d6ff88" : "#fffbe3";
    c.fillRect(u, v, i % 9 ? 1 : 2, i % 9 ? 1 : 2);
  }
  const r = Math.max(160, h * 0.54),
    px = w * (0.72 - x / 10700),
    py = h * (0.61 - y / 5360);
  // Only the center moves. Bound the backing store on high resolution displays.
  const radius = Math.min(540, Math.ceil(r));
  if (radius !== cachedRadius) bakePlanet(radius);
  c.drawImage(planet, px - r * 2.2, py - r * 1.56, r * 4.4, r * 3.12);
  c.restore();
  if (low) return;
  docks(c, x, y, w, h, t);
  // Perspective-projected tracking panels with independently rotating axles.
  c.save();
  c.translate(w / 2, h / 2);
  for (let i = Math.floor(x / 920) - 3; i <= Math.floor(x / 920) + 3; i++) {
    if (i < 2 || i === 6 || i === 7) continue;
    const u = i * 920 - x,
      v = (i % 2 ? 1280 : 540) - y * 0.47,
      z = 770 + Math.cos(i * 33) * 185;
    const a = i + t * 0.00021;
    function point(dx: number, dy: number) {
      const k = 900 / (900 + z + Math.sin(a) * dx);
      return [(u + Math.cos(a) * dx) * k, (v + dy) * k] as const;
    }
    c.save();
    c.rotate(-0.21);
    c.beginPath();
    c.moveTo(...point(0, -270));
    c.lineTo(...point(0, 570));
    c.strokeStyle = "#201f47";
    c.lineWidth = 13;
    c.stroke();
    for (let j = -4; j < 4; j++)
      for (let k = -2; k < 2; k++) {
        const l = j * 75,
          b = k * 114;
        c.fillStyle = (j + k) % 2 ? "#363271" : "#24356a";
        c.strokeStyle = "#8877c588";
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(...point(l, b));
        c.lineTo(...point(l + 72, b));
        c.lineTo(...point(l + 72, b + 109));
        c.lineTo(...point(l, b + 109));
        c.closePath();
        c.fill();
        c.stroke();
      }
    c.restore();
  }
  c.restore();
}
export function stationSteel(c: C, x: number, y: number) {
  for (let v = y; v < y + 512; v += 32)
    for (let u = x; u < x + 512; u += 128) {
      const g = c.createLinearGradient(u, v, u, v + 32);
      g.addColorStop(0, "#879bc7");
      g.addColorStop(0.12, "#425585");
      g.addColorStop(0.82, "#1c2447");
      g.addColorStop(1, "#0b112f");
      c.fillStyle = g;
      c.fillRect(u, v, 128, 32);
      c.fillStyle = "#111935";
      c.fillRect(u, v, 3, 32);
      c.fillRect(u + 10, v + 8, 76, 14);
      c.fillStyle = "#45577b";
      c.fillRect(u + 14, v + 10, 65, 9);
      c.fillStyle = (u + v) % 192 ? "#60e5ff" : "#ffb748";
      c.fillRect(u + 95, v + 10, 22, 4);
    }
}
export function reactor(
  c: C,
  x: number,
  y: number,
  t: number,
  w: number,
  h: number,
) {
  if (Math.abs(x - 5780) > w / 2 + 1280 || Math.abs(y - 2280) > h / 2 + 1280)
    return;
  c.save();
  c.translate(5780 + (x - 5780) * 0.085, 2280 + (y - 2280) * 0.085);
  light(c, 0, 0, 1170, "#9d1cf19c");
  for (let i = 0; i < 3; i++) {
    const r = 300 + i * 350;
    c.rotate((i % 2 ? 1 : -1) * t * 0.00017);
    for (let j = 0; j < 24; j++) {
      c.rotate(tau / 24);
      c.beginPath();
      c.arc(0, 0, r, 0, 0.237);
      c.lineWidth = 65;
      c.strokeStyle = "#151e46";
      c.stroke();
      c.strokeStyle = j % 4 ? "#6565b4" : "#74f6ff";
      c.lineWidth = 6;
      c.stroke();
      c.fillStyle = "#323579";
      c.fillRect(r - 52, 0, 110, 15);
    }
  }
  c.restore();
}
export function discharges(
  c: C,
  x: number,
  y: number,
  w: number,
  h: number,
  t: number,
  tick: number,
) {
  for (const [i, [u, v]] of coils.entries()) {
    if (Math.abs(u - x) > w / 2 + 235 || Math.abs(v - y) > h / 2 + 235)
      continue;
    const p = phase(tick, i),
      warn = p >= 144,
      fire = p < 7,
      col = warn || fire ? "#ff5263" : "#70ddff";
    c.save();
    c.translate(u, v);
    if (warn || fire) {
      c.fillStyle = col + "29";
      c.strokeStyle = col;
      c.lineWidth = 3;
      c.beginPath();
      c.arc(0, 0, 205, 0, tau);
      c.fill();
      c.stroke();
      c.beginPath();
      c.arc(0, 0, warn ? (205 * (180 - p)) / 36 : (205 * p) / 7, 0, tau);
      c.stroke();
      c.textAlign = "center";
      c.font = "bold 14px system-ui";
      c.fillStyle = "#fff";
      c.fillText(
        warn ? "DISCHARGE  " + ((180 - p) / 20).toFixed(1) : "PULSE",
        0,
        -58,
      );
    }
    light(c, 0, 0, fire ? 215 : 83, col + "aa");
    c.rotate(t * 0.0007);
    for (let j = 0; j < 6; j++) {
      c.rotate(tau / 6);
      c.fillStyle = "#101832";
      c.fillRect(16, -11, 23, 22);
      c.fillStyle = col;
      c.fillRect(20, -8, 7, 16);
      if (fire) {
        c.beginPath();
        c.moveTo(0, 0);
        for (let k = 1; k <= 12; k++)
          c.lineTo(k * 17, Math.sin(k * 9 + t * 0.03) * 12);
        c.stroke();
      }
    }
    c.restore();
  }
}

// A pair of deep docking gantries and passing ferries under the flight lane.
function docks(c: C, x: number, y: number, w: number, h: number, t: number) {
  c.save();
  c.translate(w / 2, h / 2);
  const alpha = Math.max(0, Math.min(1, (y - 2450) / 600, (h + 200) / 500));
  if (alpha) {
    c.globalAlpha = alpha;
    for (const distance of [0.28, 0.51]) {
      c.fillStyle = distance < 0.4 ? "#342556" : "#1f2146";
      for (let i = -2; i <= Math.ceil(w / 180) + 2; i++) {
        const px = 180 * i - w / 2 - ((x * distance) % 180);
        const n = i + Math.floor((x * distance) / 180);
        const top =
          220 + Math.sin(n * 3.3) * 116 - (y - 2800) * distance * 0.38;
        c.fillRect(px, top, 160, h + 560);
        c.fillRect(px + 22, top - 66, 16, 72);
        c.fillRect(px + 96, top - 32, 44, 48);
        c.fillStyle = "#ecaa6c";
        c.fillRect(px + 22, top - 66, 16, 4);
        for (let j = 0; j < 12; j++)
          c.fillRect(
            px + 10 + (j % 4) * 38,
            top + 28 + Math.floor(j / 4) * 31,
            21,
            5,
          );
        c.fillStyle = distance < 0.4 ? "#342556" : "#1f2146";
      }
    }
  }
  c.globalAlpha = 0.76;
  for (const i of [0, 1, 2]) {
    const px = ((t * 0.075 + i * 1031 + 16000 - x * 0.34) % 3200) - 1600;
    const py = 290 + i * 600 - y * 0.43;
    if (Math.abs(px) > w / 2 + 200 || Math.abs(py) > h / 2 + 110) continue;
    c.save();
    c.translate(px, py);
    c.rotate(-0.14);
    light(c, -110, 0, 75, "#39eeffff");
    c.fillStyle = "#191937";
    c.beginPath();
    c.moveTo(-104, -24);
    c.lineTo(55, -21);
    c.lineTo(115, 9);
    c.lineTo(65, 29);
    c.lineTo(-100, 22);
    c.fill();
    c.fillStyle = "#645575";
    c.fillRect(-90, -39, 102, 16);
    c.fillStyle = "#5af2ff";
    c.fillRect(-106, -14, 6, 22);
    c.fillRect(42, -13, 26, 6);
    c.fillStyle = "#ff9955";
    for (let j = 0; j < 5; j++) c.fillRect(-80 + j * 20, -9, 11, 4);
    c.restore();
  }
  c.restore();
}


const planet = document.createElement("canvas");
let cachedRadius = 0;
function bakePlanet(r: number) {
  cachedRadius = r;
  planet.width = Math.ceil(4.4 * r);
  planet.height = Math.ceil(3.12 * r);
  const c = planet.getContext("2d")!;
  c.translate(planet.width / 2, planet.height / 2);
  light(c, 0, 0, r * 1.54, "#54afffbb");
  c.rotate(-0.23);
  for (const front of [false, true]) {
    for (let i = 0; i < 14; i++) {
      c.lineWidth = r * (i === 2 ? 0.07 : 0.013);
      c.strokeStyle = i % 3 ? "#f5b6ff58" : "#ffce8c99";
      c.beginPath();
      c.ellipse(
        0,
        0,
        r * (1.36 + i * 0.054),
        r * (0.25 + i * 0.011),
        0,
        front ? 0 : Math.PI,
        front ? Math.PI : tau,
      );
      c.stroke();
    }
    if (front) break;
    const g = c.createRadialGradient(r * 0.46, r * 0.44, 0.12 * r, 0, 0, r);
    g.addColorStop(0, "#100f2c");
    g.addColorStop(0.68, "#272051");
    g.addColorStop(0.93, "#5270c5");
    g.addColorStop(0.99, "#76e5fa");
    g.addColorStop(1, "#fafaff");
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, r, 0, tau);
    c.fill();
  }
  light(c, -0.69 * r, -0.73 * r, 0.45 * r, "#fff8bfec");
}
