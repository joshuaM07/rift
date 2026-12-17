
import {caches as seams,liftsByMap} from "./frontiers.ts";
import { material, inks } from "./spectacle.ts";
import { stationSteel, reactor } from "./orbit.ts";
import { caches, lifts } from "./station.ts";
import { vista } from "./vista.ts";
import { Land, W, H } from "./game.ts";
import { vents, geodes } from "./world.ts";
type C = CanvasRenderingContext2D;
const image = (name: string) => {
  const img = new Image();
  img.src = "/" + name + ".webp";
  return img;
};
const rock = image("rock");
rock.onload = () => chunks.clear();
const jungle = image("sky"),
  atlas = image("horizons"),
  cave = image("depths");
const noise = (i: number) => Math.abs(Math.sin(i * 54.12) * 2643) % 1;
const mix = (n: number) => Math.max(0, Math.min(1, n));
let base = new Land();
const size = 512;
const chunks = new Map<number, HTMLCanvasElement>();
const radar = document.createElement("canvas");
radar.width = 320;
radar.height = 128;
const map = radar.getContext("2d")!;
export function invalidate(l: Land, op?: number[]) {
  const [, x, y, raw] = op || [0, W / 2, H / 2, W / 2 + 100];
  const r=Math.abs(raw);
  if (!op) {
    chunks.clear();
    if (base.arena !== l.arena) base = new Land(l.arena);
  }
  for (const k of chunks.keys()) {
    const a = (k % 32) * size,
      b = (k >> 5) * size;
    if (
      a < x + r + 48 &&
      a + size > x - r - 48 &&
      b < y + r + 48 &&
      b + size > y - r - 48
    )
      chunks.delete(k);
  }
  map.fillStyle = "#8595b0";
  for (
    let i = Math.max(0, Math.floor((x - r) / 36));
    i <= Math.min(319, (x + r) / 36);
    i++
  )
    for (
      let j = Math.max(0, Math.floor((y - r) / 36));
      j <= Math.min(127, (y + r) / 36);
      j++
    ) {
      if (l.solid(i * 36, j * 36)) map.fillRect(i, j, 1, 1);
      else map.clearRect(i, j, 1, 1);
    }
}
export function minimap(c: C, x: number, y: number, w: number) {
  c.drawImage(radar, x, y, w, w * 0.4);
}
function poly(c: C, color: string, ...pts: number[]) {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.fill();
}
const palettes = [
  ["#d7fc78", "#46c358", "#0c8369", "#643a55", "#35264b", "#211c38"],
  ["#ffe397", "#ff914b", "#c3503b", "#873749", "#512640", "#2f1e37"],
  ["#ffffff", "#75eeff", "#388ecc", "#3b548c", "#253265", "#171935"],
  ["#c4ffff", "#35d4c9", "#275099", "#462e71", "#251f48", "#12102a"],
  ["#ffe89a", "#ff7735", "#b6294d", "#693059", "#361c33", "#1d112c"],
];
const biome = (x: number, y: number) =>
  y >= 3460 ? 4 : y > 1700 ? 3 : x > 9250 ? 2 : x > 3620 ? 1 : 0;
function tile(l: Land, tx: number, ty: number) {
  const key = ty * 32 + tx;
  const old = chunks.get(key);
  if (old) {
    chunks.delete(key);
    chunks.set(key, old);
    return old;
  }
  const cv = document.createElement("canvas");
  cv.width = cv.height = size;
  const c = cv.getContext("2d")!,
    left = tx * size,
    top = ty * size;
  c.translate(-left, -top);
  let occupied = false;
  const edges: number[][] = [];
  for (let x = left - 24; x < left + size + 24; x += 4)
    for (let y = top - 32; y < top + size + 64; y += 4) {
      if (!l.solid(x, y)) continue;
      occupied = true;
      const b = biome(x, y),
        pal = palettes[b];
      const edge = !l.solid(x, y - 4);
      if (edge) edges.push([x, y, b]);
      const color = edge
        ? base.solid(x, y - 4)
          ? "#ffbf4c"
          : pal[0]
        : !l.solid(x, y - 12)
          ? pal[1]
          : !l.solid(x, y - 20 + 4 * Math.sin(x / 7))
            ? pal[2]
            : !l.solid(x, y - 32)
              ? pal[3]
              : !l.solid(x, y + 12)
                ? pal[5]
                : pal[4];
      // Merge solid interiors into strips. Keep the edge bands individually shaded.
      let end = y + 4;
      if (color === pal[4]) {
        while (
          end < top + size &&
          l.solid(x, end) &&
          l.solid(x, end + 12) &&
          biome(x, end) === b
        )
          end += 4;
      }
      c.fillStyle = color;
      c.fillRect(x, y, 4, end - y);
      y = end - 4;
    }
  if (chunks.size >= 28) chunks.delete(chunks.keys().next().value!);
  if (!occupied) {
    // Cache empty space until a terrain edit invalidates this chunk.
    cv.width = cv.height = 0;
    chunks.set(key, cv);
    return cv;
  }
  c.globalCompositeOperation = "source-atop";
  if (l.arena===1||l.arena===3) stationSteel(c, left, top);
  else if (rock.naturalWidth) {
    const idx = l.arena===4?2:l.arena===2?1:[0, 1, 2, 3, 1][biome(left + 256, top + 256)];
    c.save();
    c.globalAlpha = 0.9;
    c.translate(left + 256, top + 256);
    c.scale(tx % 2 ? -1 : 1, ty % 2 ? -1 : 1);
    c.drawImage(
      rock,
      (idx % 2) * 512 + 4,
      idx > 1 ? 516 : 4,
      504,
      504,
      -256,
      -256,
      512,
      512,
    );
    c.restore();
  }
  // Structural materials are clipped to surviving cells, including fresh craters.
  c.save();
  const timber = left < 3550 && left + size > 2100 && top < 1240;
  const bridge =
    left < 5400 && left + size > 3700 && top < 905 && top + size > 850;
  const temple = left < 7000 && left + size > 5540 && top < 1480;
  if (!l.arena && (timber || bridge || temple)) {
    c.beginPath();
    if (timber) c.rect(2100, 190, 1450, 1030);
    if (bridge) c.rect(3790, 852, 1580, 44);
    if (temple) c.rect(5580, 480, 1330, 1000);
    c.clip();
    const step = temple ? 48 : 20;
    for (let y = Math.floor(top / step) * step; y < top + size; y += step) {
      for (
        let x = left - 128 + ((y / step) % 2) * 64;
        x < left + size;
        x += 128
      ) {
        c.fillStyle = temple ? "#9e513c99" : "#874029df";
        c.fillRect(x, y, 128, step);
        c.fillStyle = "#36192dcc";
        c.fillRect(x, y, 128, 3);
        c.fillRect(x, y, 3, step);
        c.fillStyle = "#ffcf8199";
        c.fillRect(x + 3, y + 3, 125, 2);
        if (!temple) {
          c.fillRect(x + 8, y + 8, 4, 4);
          c.fillRect(x + 118, y + 8, 4, 4);
        } else {
          poly(
            c,
            "#ffc85277",
            x + 64,
            y + 8,
            x + 78,
            y + 24,
            x + 64,
            y + 40,
            x + 50,
            y + 24,
          );
          poly(
            c,
            "#672844",
            x + 64,
            y + 14,
            x + 72,
            y + 24,
            x + 64,
            y + 34,
            x + 56,
            y + 24,
          );
        }
      }
    }
  }
  c.restore();
  // Mineral seams and aggregate are drawn into the cached surface mask.
  for (let j = 0; j < 340; j++) {
    const x = left + noise(j + left + 3) * size,
      y = top + noise(j * 7 + top + 1) * size;
    if (!l.solid(x, y)) continue;
    const m = material(l, x, y);
    if (m === "timber" || m === "steel") continue;
    const n = noise(x + y),
      r = 1 + n ** 5 * 7;
    poly(
      c,
      "#140b2866",
      x - r,
      y,
      x - r * 0.5,
      y - r * 0.6,
      x + r,
      y - r * 0.33,
      x + r * 0.8,
      y + r * 0.55,
      x - r * 0.6,
      y + r * 0.42,
    );
    poly(
      c,
      inks[m][1] + "6a",
      x - r,
      y,
      x - r * 0.5,
      y - r * 0.7,
      x + r,
      y - r * 0.34,
      x,
      y - r * 0.16,
    );
  }
  // Bevel and underside shading follow the current collision mask.
  for (let x = left; x < left + size; x += 4)
    for (let y = top; y < top + size; y += 4) {
      if (!l.solid(x, y)) continue;
      if (
        l.rev &&
        ((!l.solid(x + 4, y) && base.solid(x + 4, y)) ||
          (!l.solid(x - 4, y) && base.solid(x - 4, y)) ||
          (!l.solid(x, y + 4) && base.solid(x, y + 4)))
      ) {
        c.fillStyle = "#21142adb";
        c.fillRect(x - 5, y - 6, 14, 15);
        c.fillStyle = l.arena ? "#ffb442" : "#ff6337";
        c.fillRect(x, y, 4, 4);
        continue;
      }
      if (!l.solid(x, y + 12) || !l.solid(x + 12, y)) {
        c.fillStyle = "#120f29a8";
        c.fillRect(x, y, 4, 4);
      } else if (!l.solid(x - 8, y)) {
        c.fillStyle = "#ffdcad45";
        c.fillRect(x, y, 4, 4);
      }
    }
  for (const [x, y, b] of edges) {
    if (base.solid(x, y - 4)) {
      const n = noise(x + y * 17);
      c.fillStyle = "#120d25cb";
      c.fillRect(x, y, 4, 12 + n * 16);
      c.fillStyle = l.arena ? "#f36530" : "#9e402d";
      c.fillRect(x, y, 4, 5 + n * 6);
      c.fillStyle = n > 0.86 ? "#fff899" : "#ff9136";
      c.fillRect(x, y, 4, 2 + n * 2);
      continue;
    }
    const pal = palettes[l.arena===4?2:l.arena===2?4:l.arena ? 3 : b];
    c.fillStyle = pal[2] + "af";
    c.fillRect(x, y, 4, 14);
    c.fillStyle = pal[0];
    c.fillRect(x, y, 4, 3);
  }
  c.globalCompositeOperation = "source-over";
  if (!l.arena) {
    for (let x = left; x < left + size; x += 4)
      for (let y = top - 64; y < top + size; y += 4) {
        if (!l.solid(x, y) || l.solid(x, y + 4)) continue;
        const n = noise(x + y),
          b = biome(x, y);
        if (n < 0.84) continue;
        if (b === 0) {
          c.fillStyle = "#19453b";
          c.fillRect(x, y, 2, 24 + n * 31);
          for (let i = 1; i < 7; i++)
            poly(
              c,
              i % 2 ? "#388554" : "#18624b",
              x,
              y + i * 7,
              x + (i % 2 ? 8 : -7),
              y + i * 7 - 3,
              x,
              y + i * 7 + 10,
            );
        } else if (b === 2 || b === 3) {
          poly(
            c,
            "#2f628c",
            x - 5,
            y - 3,
            x + 3,
            y + 6 + noise(y - x) * 38,
            x + 9,
            y - 2,
          );
          poly(
            c,
            "#7dfaffbb",
            x - 5,
            y,
            x + 3,
            y + 6 + noise(y - x) * 38,
            x,
            y + 1,
          );
        }
      }
    for (const [x, y, b] of edges) {
      const pal = palettes[b],
        n = noise(x + y * 31);
      if (base.solid(x, y - 4)) {
        poly(c, "#ff6934", x, y, x + 6, y, x + 2, y + 6 + n * 11);
        continue;
      }
      if (b === 0) {
        if (material(l, x, y) === "timber") continue;
        if (n > 0.52) {
          const len = 5 + noise(x * 3 + y) * 17;
          poly(
            c,
            "#17454a",
            x - 5,
            y + 4,
            x - len * 0.6,
            y - len,
            x + 3,
            y + 2,
          );
          poly(
            c,
            n > 0.73 ? "#8cde4f" : "#3dbe57",
            x - 2,
            y + 2,
            x + len * 0.35,
            y - len * 0.78,
            x + 4,
            y + 4,
          );
        }
        for (let k = 0; k < 2; k++) {
          c.beginPath();
          c.fillStyle = pal[2 - k];
          c.ellipse(
            x,
            y + 11 - k * 6,
            5,
            6 + noise(x + k) * 9,
            n * 1.6 - 0.8,
            0,
            7,
          );
          c.fill();
        }
        if (n > 0.92) {
          c.fillStyle = "#ff7397";
          c.beginPath();
          c.arc(x, y - 7, 3, 0, 7);
          c.fill();
        }
      } else if (b === 2 || b === 3) {
        if (n > 0.77) {
          const h = 6 + n * n * (b === 3 ? 29 : 12);
          poly(c, pal[1], x - 5, y + 6, x + 2, y - h, x + 8, y + 7);
          poly(c, pal[0], x - 5, y + 6, x + 2, y - h, x, y + 5);
        }
      } else if (n > 0.74)
        poly(c, pal[1], x - 5, y + 8, x, y - 5, x + 10, y + 5);
    }
  }
  mesh.set(cv, walls(l, left, top));
  chunks.set(key, cv);
  return cv;
}
// Project the back rim toward the camera's vanishing point. A tile owns
// both its front texture and its mesh, so terrain edits evict both.
type Face = [number, number, number, number, string, number, number];
const mesh = new WeakMap<HTMLCanvasElement, Face[]>();
function walls(l: Land, left: number, top: number) {
  const faces: Face[] = [];
  for (const [nx, ny] of [
    [0, -1],
    [0, 1],
    [1, 0],
    [-1, 0],
  ]) {
    for (let i = 0; i < size; i += 4) {
      let start = -1;
      for (let j = 0; j <= size; j += 4) {
        const x = left + (nx ? i : j),
          y = top + (nx ? j : i);
        if (j < size && l.solid(x, y) && !l.solid(x + 4 * nx, y + 4 * ny)) {
          if (start < 0) start = j;
        } else if (start >= 0) {
          const u = x + Math.max(0, nx) * 4,
            v = y + Math.max(0, ny) * 4;
          const pal = palettes[l.arena===4?2:l.arena===2?4:l.arena ? 3 : biome(u, v)];
          faces.push([
            u - (ny ? j - start : 0),
            v - (nx ? j - start : 0),
            u,
            v,
            pal[ny < 0 ? 1 : ny ? 5 : nx < 0 ? 2 : 3],
            nx,
            ny,
          ]);
          start = -1;
        }
      }
    }
  }
  return faces;
}
// Batch visible projected faces by material. Back-facing quads are hidden
// by the opaque front mask, so they never need to enter the draw queue.
function relief(
  c: C,
  cv: HTMLCanvasElement,
  cx: number,
  cy: number,
  w: number,
  h: number,
) {
  const groups = new Map<string, Path2D>();
  const rim = new Path2D();
  for (const [x, y, u, v, color, nx, ny] of mesh.get(cv)!) {
    if ((cx - x) * 0.042 * nx + ((cy - y) * 0.042 - 15) * ny <= 0) continue;
    if (
      x > cx + w / 2 + 50 ||
      u < cx - w / 2 - 50 ||
      y > cy + h / 2 + 50 ||
      v < cy - h / 2 - 50
    )
      continue;
    const a = x + (cx - x) * 0.042,
      b = y + (cy - y) * 0.042 - 15;
    const d = u + (cx - u) * 0.042,
      e = v + (cy - v) * 0.042 - 15;
    let path = groups.get(color);
    if (!path) {
      path = new Path2D();
      groups.set(color, path);
    }
    path.moveTo(x, y);
    path.lineTo(u, v);
    path.lineTo(d, e);
    path.lineTo(a, b);
    path.closePath();
    rim.moveTo(a, b);
    rim.lineTo(d, e);
  }
  if (!groups.size) return;
  c.lineWidth = 1;
  for (const [color, path] of groups) {
    c.fillStyle = c.strokeStyle = color;
    c.fill(path);
    c.stroke(path);
  }
  c.lineWidth = 3;
  c.strokeStyle = "#19164166";
  c.stroke(rim);
}
function structures(
  c: C,
  cx: number,
  cy: number,
  t: number,
  w: number,
  h: number,
) {
  c.save();
  for (const [x, top, bottom] of base.arena>=2?liftsByMap[base.arena]:base.arena ? lifts : vents) {
    if (Math.abs(x - cx) > w / 2 + 110) continue;
    const glow = c.createLinearGradient(x - 76, 0, x + 76, 0);
    glow.addColorStop(0, "#55ffff00");
    glow.addColorStop(0.5, "#92ffff50");
    glow.addColorStop(1, "#55ffff00");
    c.fillStyle = glow;
    c.fillRect(x - 76, top, 152, bottom - top);
    for (let k = 0; k < 105; k++) {
      const y =
        bottom - ((k * 103 + t * (0.38 + noise(k) * 0.15)) % (bottom - top));
      if (Math.abs(y - cy) > h / 2 + 80) continue;
      const px = x + noise(k + 5) * 138 - 69;
      c.fillStyle = "#adffffaa";
      c.fillRect(px, y, 2, 10 + noise(k) * 28);
      if (k % 6 === 0)
        poly(c, "#e0ffffcc", px - 10, y, px, y - 12, px + 10, y, px, y - 6);
    }
  }
  if (base.arena) {
    c.restore();
    if(base.arena===1)reactor(c, cx, cy, t, w, h);
    return;
  }
  // Rear hull rigging, broken suspension cables and temple sun dial
  c.translate(cx * 0.055, cy * 0.055);
  c.scale(0.945, 0.945);
  function wire(x: number, y: number, u: number, v: number, bow: number) {
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo((x + u) / 2, (y + v) / 2 + bow, u, v);
    c.strokeStyle = "#32233eaa";
    c.lineWidth = 6;
    c.stroke();
    c.strokeStyle = "#ffdc8a";
    c.lineWidth = 1;
    c.stroke();
  }
  if (cy < 1800 && cx < 4200) {
    for (const [x, y, r] of [
      [2532, 310, 320],
      [3118, 500, 188],
    ]) {
      wire(x - r, 820, x, y, 88);
      wire(x, y, x + r, 820, 58);
      for (let i = 0; i < 8; i++) {
        const a = i / 8,
          b = a + 0.125,
          wind = Math.sin(t * 0.002 + i * 0.3) * 13;
        const offset = (z: number) => x + Math.sin(z * Math.PI) * 68 + wind;
        poly(
          c,
          i % 2 ? "#d4774dcc" : "#fff1bccc",
          offset(a),
          y + 90 + a * r,
          offset(a) + r * (0.87 - 0.35 * a),
          y + 90 + a * r,
          offset(b) + r * (0.87 - 0.35 * b),
          y + 90 + b * r,
          offset(b),
          y + 90 + b * r,
        );
      }
    }
  }
  if (cy < 1800 && Math.abs(cx - 4600) < 1700) {
    for (const x of [3850, 5290]) {
      poly(c, "#492038ce", x - 30, 850, x - 13, 295, x + 18, 295, x + 30, 850);
      poly(c, "#ffbc64bd", x - 13, 295, x - 5, 295, x - 16, 850, x - 30, 850);
      poly(c, "#ce335e", x + 12, 297, x + 155, 327, x + 90, 342, x + 12, 369);
    }
    wire(3850, 350, 5290, 350, 860);
    for (let i = 0; i <= 16; i++) {
      const x = 3850 + i * 90;
      wire(x, 350 + ((1720 * i) / 16) * (1 - i / 16), x, 850, 0);
    }
  }
  if (Math.abs(cx - 8330) < 1800 && cy < 2000) {
    c.save();
    c.translate(8330, 850);
    // Rotating inclined orbits. Project each 3D bead using its depth.
    for (let j = 0; j < 3; j++) {
      c.rotate(1.047);
      for (let i = 0; i < 84; i++) {
        const a = (i * Math.PI) / 42 + t * 0.00045,
          z = Math.sin(a) * 390,
          k = 1300 / (1300 - z);
        c.fillStyle = z > 0 ? "#fff3aecc" : "#ad69da99";
        c.beginPath();
        c.arc(
          Math.cos(a) * 475 * k,
          Math.sin(a) * 198 * k,
          (i % 7 ? 3 : 12) * k,
          0,
          Math.PI * 2,
        );
        c.fill();
      }
    }
    c.restore();
  }
  if (Math.abs(cx - 6220) < 1300 && cy < 1900) {
    c.translate(6220, 730);
    c.rotate(t * 0.00016);
    for (let i = 0; i < 36; i++) {
      c.rotate(Math.PI / 18);
      poly(c, "#ffce5d99", -14, -365, 0, i % 3 ? -411 : -495, 14, -365);
    }
  }
  c.restore();
}

export function terrain(
  c: C,
  l: Land,
  cx: number,
  cy: number,
  w: number,
  h: number,
  t: number,
) {
  const x0 = cx - w / 2,
    y0 = cy - h / 2;
  structures(c, cx, cy, t, w, h);
  const tiles = [];
  c.save();
  for (
    let i = Math.max(0, Math.floor((x0 - 48) / size));
    i * size < Math.min(W, cx + w / 2 + 48);
    i++
  )
    for (
      let j = Math.max(0, Math.floor((y0 - 48) / size));
      j * size < Math.min(H, cy + h / 2 + 48);
      j++
    ) {
      const cv = tile(l, i, j);
      if (!cv.width) continue;
      tiles.push({ cv, i, j });
      relief(c, cv, cx, cy, w, h);
    }
  c.restore();
  for (const { cv, i, j } of tiles) c.drawImage(cv, i * size, j * size);
  for (const { x, y } of l.arena>=2?seams[l.arena]:l.arena ? caches : geodes) {
    const lip = x + (x > 9000 ? 120 : -120);
    if (!l.solid(lip, y)) continue;
    c.save();
    c.translate(lip, y);
    c.globalAlpha = 0.65 + 0.3 * Math.sin(t * 0.005);
    for (let k = -1; k <= 1; k++)
      poly(
        c,
        "#ffdb64",
        k * 10 - 3,
        8,
        k * 12,
        -12 - 8 * Math.cos(k),
        k * 10 + 3,
        9,
      );
    c.restore();
  }
  if (l.arena) return;
  // Water curtains fall from surviving ledges and stop at the next floor.
  for (const [x, y] of [
    [390, 700],
    [920, 720],
    [1530, 1012],
    [279, 1120],
    [2960, 2652],
    [8210, 1120],
  ]) {
    if (Math.abs(cx - x) > w / 2 + 50 || !l.solid(x, y)) continue;
    let bottom = y + 50;
    while (bottom < H && (l.solid(x, bottom) || l.solid(x, bottom - 8)))
      bottom += 8;
    while (bottom < H && !l.solid(x, bottom)) bottom += 8;
    const grad = c.createLinearGradient(x, y, x + 44, y);
    grad.addColorStop(0, "#7af5ff22");
    grad.addColorStop(0.42, "#47cbefad");
    grad.addColorStop(1, "#eaffff55");
    c.fillStyle = grad;
    c.fillRect(x, y + 4, 44, bottom - y);
    c.fillStyle = "#e0ffffad";
    for (let i = 0; i < 17; i++)
      c.fillRect(
        x + noise(i) * 44,
        y + ((t * 0.34 + 78 * i) % (bottom - y)),
        2,
        11,
      );
  }
}
// The sky pans across a larger painted canvas. Scale only on resize.
const skies = new Map<string, HTMLCanvasElement>();
export function backdrop(
  c: C,
  x: number,
  y: number,
  w: number,
  h: number,
  t: number,
  low: boolean,
) {
  c.fillStyle = "#201935";
  c.fillRect(0, 0, w, h);
  const depth = mix((y - 1400) / 380),
    red = mix((x - 3360) / 520),
    ice = mix((x - 9000) / 500);
  function layer(img: HTMLImageElement, alpha: number, u: number, strip = -1) {
    if (!alpha || !img.naturalWidth) return;
    const sw = img.naturalWidth,
      sh =
        strip < 0 ? img.naturalHeight : Math.floor(img.naturalHeight / 2) - 4;
    const k = Math.max((w * 1.12) / sw, (h * 1.14) / sh);
    const key = img.src + strip;
    let scaled = skies.get(key);
    const dw = Math.ceil(sw * k),
      dh = Math.ceil(sh * k);
    if (dw * dh > 4200000) {
      c.globalAlpha = alpha;
      c.drawImage(
        img,
        0,
        strip < 0 ? 0 : strip * (sh + 4) + 2,
        sw,
        sh,
        (w - dw) * mix(u),
        (h - dh) * mix(y / 1300),
        dw,
        dh,
      );
      c.globalAlpha = 1;
      return;
    }
    if (!scaled || scaled.width !== dw || scaled.height !== dh) {
      scaled = document.createElement("canvas");
      scaled.width = dw;
      scaled.height = dh;
      scaled
        .getContext("2d")!
        .drawImage(
          img,
          0,
          strip < 0 ? 0 : strip * (sh + 4) + 2,
          sw,
          sh,
          0,
          0,
          dw,
          dh,
        );
      if (skies.size >= 2 && !skies.has(key))
        skies.delete(skies.keys().next().value!);
      skies.set(key, scaled);
    }
    c.globalAlpha = alpha;
    c.drawImage(
      scaled,
      Math.round((w - dw) * mix(u)),
      Math.round((h - dh) * mix(y / 1300)),
    );
    c.globalAlpha = 1;
  }
  if (depth < 1) {
    if (red < 1) layer(jungle, 1, x / 3900);
    if (ice < 1) layer(atlas, red, (x - 3360) / 6000, 0);
    layer(atlas, ice, (x - 9000) / 2520, 1);
  }
  layer(cave, depth, x / W);
  const fire = mix((y - 3200) / 400);
  if (fire) {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#82104848");
    g.addColorStop(1, "#ff4116d1");
    c.globalAlpha = fire;
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.globalAlpha = 1;
  }
  if (low) return;
  vista(c, x, y, w, h, t);
  for (let i = 0; i < 5; i++) {
    const px = ((i * 739 + t * 0.018 - x * 0.24 + 5000) % (w + 600)) - 300;
    const py = h * (0.26 + noise(i + 6) * 0.74);
    c.drawImage(mist[depth > 0.5 ? 1 : 0], px - 280, py - 45);
  }
}
const mist = ["#fff7d077", "#81ebff44"].map((ink) => {
  const layer = document.createElement("canvas");
  layer.width = 560;
  layer.height = 90;
  const c = layer.getContext("2d")!;
  c.translate(280, 45);
  c.scale(1, 0.16);
  const fog = c.createRadialGradient(0, 0, 0, 0, 0, 280);
  fog.addColorStop(0, ink);
  fog.addColorStop(1, "#ffffff00");
  c.fillStyle = fog;
  c.fillRect(-280, -280, 560, 560);
  return layer;
});
const shade = document.createElement("canvas");
shade.width = 0;
export function foreground(
  c: C,
  x: number,
  y: number,
  w: number,
  h: number,
  t: number,
) {
  const b = biome(x, y);
  c.save();
  if (shade.width !== w || shade.height !== h) {
    shade.width = w;
    shade.height = h;
    const g = shade.getContext("2d")!;
    const vignette = g.createRadialGradient(
      w * 0.5,
      h * 0.45,
      h * 0.4,
      w * 0.5,
      h * 0.45,
      Math.hypot(w, h) * 0.53,
    );
    vignette.addColorStop(0, "#0c042800");
    vignette.addColorStop(1, "#0c04286e");
    g.fillStyle = vignette;
    g.fillRect(0, 0, w, h);
  }
  c.drawImage(shade, 0, 0);
  // Near-camera fronds, wind-blown red pennants and clusters of faceted crystals.
  for (let i = -1; i < Math.ceil(w / 330) + 2; i++) {
    const seed = i + Math.floor((x * 1.24) / 330);
    const px = i * 330 - ((x * 1.24) % 330);
    const base = h + Math.sin(seed * 15 - y * 0.013) * 18 + 18;
    if (Math.abs(px - w / 2) < w * 0.24) continue;
    c.save();
    c.translate(px, base);
    c.scale(h / 640, h / 640);
    if (b === 0) {
      for (let j = -4; j <= 4; j++) {
        c.save();
        c.rotate(j * 0.34 + Math.sin(t * 0.002 + i) * 0.09);
        const len = 52 + noise(seed * 11 + j) * 100;
        c.beginPath();
        c.moveTo(0, 0);
        c.quadraticCurveTo(-36, -len * 0.54, 14, -len);
        c.quadraticCurveTo(24, -len * 0.4, 0, 0);
        c.fillStyle = j % 2 ? "#10283fee" : "#103745ef";
        c.fill();
        poly(c, "#327367ad", 0, 0, 12, -len + 8, 6, -len * 0.3);
        c.restore();
      }
    } else if (b === 1) {
      for (let j = 0; j < 5; j++) {
        const l = noise(seed + j) * 84;
        poly(
          c,
          "#421c39ee",
          j * 21 - 30,
          0,
          j * 21 - 26,
          -l,
          j * 21 + 8,
          -l - 7,
          j * 21 + 24,
          0,
        );
      }
    } else {
      for (let j = -3; j <= 3; j++) {
        const len = noise(seed * 3 + j) * 90 + 17,
          k = j * 23;
        poly(c, "#141231ee", k - 20, 0, k + j * 9, -len, k + 16, 0);
        poly(
          c,
          b === 4 ? "#aa3049aa" : "#36799b99",
          k - 20,
          0,
          k + j * 9,
          -len,
          k - 4,
          -len * 0.28,
        );
      }
    }
    c.restore();
  }
  c.restore();
}
