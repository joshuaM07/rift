import { Land, W, H } from "./game.ts";
import { zone } from "./world.ts";
type C = CanvasRenderingContext2D;
const image = (name: string) => {
  const img = new Image();
  img.src = "/" + name + ".webp";
  return img;
};
const rock = image("rock");
rock.onload = () => chunks.clear();
const isles = image("isles"),
  jungle = image("sky"),
  atlas = image("horizons"),
  cave = image("depths");
const noise = (i: number) => Math.abs(Math.sin(i * 54.12) * 2643) % 1;
const mix = (n: number) => Math.max(0, Math.min(1, n));
const base = new Land();
const size = 512;
const chunks = new Map<number, HTMLCanvasElement>();
const radar = document.createElement("canvas");
radar.width = 320;
radar.height = 128;
const map = radar.getContext("2d")!;
export function invalidate(l: Land, op?: number[]) {
  const [, x, y, r] = op || [0, 3200, 1280, 3300];
  if (!op) chunks.clear();
  for (const k of chunks.keys()) {
    const a = (k % 16) * size,
      b = (k >> 4) * size;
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
    let i = Math.max(0, Math.floor((x - r) / 20));
    i <= Math.min(319, (x + r) / 20);
    i++
  )
    for (
      let j = Math.max(0, Math.floor((y - r) / 20));
      j <= Math.min(127, (y + r) / 20);
      j++
    ) {
      if (l.solid(i * 20, j * 20)) map.fillRect(i, j, 1, 1);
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
  y >= 2060 ? 4 : y > 1000 ? 3 : x > 4290 ? 2 : x > 2110 ? 1 : 0;
function tile(l: Land, tx: number, ty: number) {
  const key = ty * 16 + tx;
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
  const edges: number[][] = [];
  for (let x = left - 24; x < left + size + 24; x += 4)
    for (let y = top - 32; y < top + size + 64; y += 4) {
      if (!l.solid(x, y)) continue;
      const b = biome(x, y),
        pal = palettes[b];
      const edge = !l.solid(x, y - 4);
      if (edge) edges.push([x, y, b]);
      c.fillStyle = edge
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
      c.fillRect(x, y, 4, 4);
    }
  c.globalCompositeOperation = "source-atop";
  if (rock.naturalWidth) {
    const idx = [0, 1, 2, 3, 1][biome(left + 256, top + 256)];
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
  // Bevel and underside shading follow the current collision mask.
  for (let x = left; x < left + size; x += 4)
    for (let y = top; y < top + size; y += 4) {
      if (!l.solid(x, y)) continue;
      if (!l.solid(x, y + 12) || !l.solid(x + 12, y)) {
        c.fillStyle = "#120f29a8";
        c.fillRect(x, y, 4, 4);
      } else if (!l.solid(x - 8, y)) {
        c.fillStyle = "#ffdcad45";
        c.fillRect(x, y, 4, 4);
      }
    }
  for (const [x, y, b] of edges) {
    const pal = palettes[b];
    c.fillStyle = pal[2] + "af";
    c.fillRect(x, y, 4, 14);
    c.fillStyle = pal[0];
    c.fillRect(x, y, 4, 3);
  }
  c.globalCompositeOperation = "source-over";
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
    } else if (n > 0.74) poly(c, pal[1], x - 5, y + 8, x, y - 5, x + 10, y + 5);
  }
  if (chunks.size >= 28) chunks.delete(chunks.keys().next().value!);
  chunks.set(key, cv);
  return cv;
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
  for (let i = Math.floor(x0 / size); i * size < cx + w / 2; i++)
    for (let j = Math.floor(y0 / size); j * size < cy + h / 2; j++)
      c.drawImage(tile(l, i, j), i * size, j * size);
  // Water curtains fall from surviving ledges and stop at the next floor.
  for (const [x, y] of [
    [390, 700],
    [945, 572],
    [1570, 436],
    [1370, 1216],
    [4070, 1344],
    [5260, 1232],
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
  const depth = mix((y - 800) / 380),
    red = mix((x - 1820) / 520),
    ice = mix((x - 4050) / 500);
  function layer(img: HTMLImageElement, alpha: number, u: number, strip = -1) {
    if (!alpha || !img.naturalWidth) return;
    const sw = img.naturalWidth,
      sh =
        strip < 0 ? img.naturalHeight : Math.floor(img.naturalHeight / 2) - 4;
    const k = Math.max((w * 1.12) / sw, (h * 1.14) / sh);
    c.globalAlpha = alpha;
    c.drawImage(
      img,
      0,
      strip < 0 ? 0 : strip * (sh + 4) + 2,
      sw,
      sh,
      (w - sw * k) * mix(u),
      (h - sh * k) * mix((y - (strip === 2 ? 960 : 0)) / 1300),
      sw * k,
      sh * k,
    );
    c.globalAlpha = 1;
  }
  if (depth < 1) {
    layer(jungle, 1, x / 2340);
    layer(atlas, red, (x - 1770) / 2800, 0);
    layer(atlas, ice, (x - 4030) / 2410, 1);
  }
  layer(cave, depth, x / W);
  const fire = mix((y - 1840) / 400);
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
  // Independent middle-distance silhouettes drift more quickly than the horizon.
  for (let i = -1; i < Math.ceil(w / 125) + 2; i++) {
    const n = i + Math.floor((x * 0.39) / 125),
      sx = i * 125 - ((x * 0.39) % 125),
      sz = noise(n) * h * 0.27 + 45;
    if (depth > 0.45) {
      poly(c, "#0a0b2b65", sx - 100, 0, sx + 15, sz, sx + 54, 0);
      poly(c, "#25144390", sx - 90, h, sx, h - sz, sx + 24, h);
    } else if (x > 4290) {
      for (let j = 0; j < 4; j++)
        poly(
          c,
          "#18234e65",
          sx - 60 + j * 9,
          h - j * sz * 0.15,
          sx,
          h - sz * 0.56 - j * sz * 0.15,
          sx + 60 - j * 9,
          h - j * sz * 0.15,
        );
    } else if (x > 2110) {
      poly(
        c,
        "#74344f59",
        sx - 75,
        h,
        sx - 50,
        h - sz,
        sx + 16,
        h - sz - 5,
        sx + 23,
        h - sz * 0.34,
        sx + 55,
        h,
      );
    } else {
      for (let j = 0; j < 5; j++) {
        c.beginPath();
        c.fillStyle = "#0f49674d";
        c.ellipse(sx, h, 20, sz * 0.72, j * 0.5 - 1, 0, 7);
        c.fill();
      }
    }
  }
  // Landmarks are separate transparent sprites at intermediate depth.
  for (let i = -1; i < 9; i++) {
    const sx = (i * 1010 - x) * 0.57 + w / 2;
    if (i === 0 || Math.abs(sx - w / 2) > w / 2 + 380) continue;
    for (let j = 0; j < 2; j++) {
      const idx = j ? 3 : i < 3 ? 0 : i < 5 ? 1 : 2;
      const sy =
        h * 0.48 +
        ((j ? 1650 : 440) - y) * 0.5 +
        Math.sin(i * 11) * h * 0.21 +
        Math.sin(t * 0.0007 + i) * 9;
      const span = h * (0.4 + noise(i + 15) * 0.29);
      c.globalAlpha = (j ? depth : 1 - depth) * 0.66;
      if (isles.naturalWidth && c.globalAlpha > 0)
        c.drawImage(
          isles,
          (idx % 2) * 512,
          idx > 1 ? 494 : 0,
          512,
          idx > 1 ? 520 : 490,
          sx - span / 2,
          sy - span / 2,
          span,
          span,
        );
      c.globalAlpha = 1;
    }
  }
  // Drifting translucent mist between midground and the playable terrain.
  for (let i = 0; i < 5; i++) {
    const px = ((i * 739 + t * 0.018 - x * 0.24 + 5000) % (w + 600)) - 300;
    const py = h * (0.26 + noise(i + 6) * 0.74);
    c.save();
    c.translate(px, py);
    c.scale(1, 0.16);
    const fog = c.createRadialGradient(0, 0, 0, 0, 0, 280);
    fog.addColorStop(0, depth > 0.5 ? "#81ebff44" : "#fff7d077");
    fog.addColorStop(1, "#ffffff00");
    c.fillStyle = fog;
    c.fillRect(-280, -280, 560, 560);
    c.restore();
  }
  for (let i = 0; i < 70; i++) {
    const u = (noise(i + 22) * w * 3 + t * 0.024 - x * 0.24 + w * 4) % w;
    const v =
      (noise(i) * h * 3 +
        t * (fire || depth ? -0.035 : 0.032) -
        y * 0.12 +
        h * 1000) %
      h;
    c.fillStyle = fire
      ? "#ffd673"
      : depth
        ? "#6bfaff99"
        : ice
          ? "#fff9"
          : "#fff7bb99";
    c.beginPath();
    c.arc(u, v, 1 + (i % 3), 0, 7);
    c.fill();
  }
}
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
  const vignette = c.createRadialGradient(
    w * 0.5,
    h * 0.45,
    h * 0.4,
    w * 0.5,
    h * 0.45,
    Math.hypot(h, w) * 0.53,
  );
  vignette.addColorStop(0, "#0c042800");
  vignette.addColorStop(1, "#0c04286e");
  c.fillStyle = vignette;
  c.fillRect(0, 0, w, h);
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
export function blastFX(c: C, r: number, u: number, low: boolean) {
  const purple = r === 142,
    large = r > 180;
  const hot = purple ? "#f6a9ff" : "#ffdf61",
    mid = purple ? "#9044ff" : "#ff5724";
  const radius = r * Math.sqrt(u);
  c.save();
  c.globalCompositeOperation = "lighter";
  const glow = c.createRadialGradient(0, 0, 0, 0, 0, r * 1.55);
  glow.addColorStop(0, hot);
  glow.addColorStop(0.34, mid + "8a");
  glow.addColorStop(1, mid + "00");
  c.fillStyle = glow;
  c.fillRect(-2 * r, -2 * r, 4 * r, 4 * r);
  for (let i = 0; i < (low ? 10 : 29); i++) {
    c.rotate(2.4);
    const len = radius * (0.65 + noise(i) * 1.6);
    poly(
      c,
      i % 2 ? hot + "bc" : mid + "aa",
      radius * 0.3,
      -5,
      len,
      0,
      radius * 0.28,
      7,
    );
  }
  c.restore();
  for (let i = 0; i < (low ? 8 : 24); i++) {
    const a = i * 2.4,
      d = radius * (0.51 + noise(i) * 0.44);
    const x = Math.sin(a) * d,
      y = Math.cos(a) * d - u * r * 0.55;
    const sz = r * (0.16 + noise(i + 8) * 0.21) * (0.5 + u);
    const smoke = c.createRadialGradient(x, y + sz * 0.45, 0, x, y, sz);
    smoke.addColorStop(0, u < 0.45 ? hot : "#693a5b");
    smoke.addColorStop(0.5, u < 0.45 ? mid : "#412f4a");
    smoke.addColorStop(1, "#291e3c00");
    c.fillStyle = smoke;
    c.fillRect(x - sz, y - sz, sz * 2, sz * 2);
  }
  if (large) {
    const rise = r * u * 1.5;
    for (let i = -8; i <= 8; i++) {
      const x = i * radius * 0.144,
        y = -rise + i * i * radius * 0.005,
        sz = radius * (0.28 + 0.1 * noise(i));
      const cloud = c.createRadialGradient(x, y, 0, x, y, sz + 0.01);
      cloud.addColorStop(0, "#fff6aa");
      cloud.addColorStop(0.62, "#ff782e");
      cloud.addColorStop(1, "#9f244700");
      c.fillStyle = cloud;
      c.fillRect(x - sz, y - sz, 2 * sz, 2 * sz);
    }
  }
  for (let i = 0; i < (low ? 10 : 38); i++) {
    const a = i * 2.4,
      d = radius * (0.9 + noise(i + 3) * 1.48);
    c.save();
    c.translate(Math.cos(a) * d, Math.sin(a) * d + u * u * r * 0.78);
    c.rotate(a + u * 8);
    const sz = 2 + noise(i) * 9;
    poly(c, i % 3 ? "#45223e" : hot, -sz, -sz * 0.4, sz, -sz, sz * 0.4, sz);
    poly(c, mid, -sz, -sz * 0.4, sz, -sz, 0, 0);
    c.restore();
  }
}
