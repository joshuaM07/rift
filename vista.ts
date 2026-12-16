// Camera looks down +Z. All dimensions are world units. Bake static triangles
// into depth bands, then reproject only the visible bands as the camera moves.
type Vertex = [number, number, number];
type Face = {
  points: Vertex[];
  ink: string;
  z: number;
  left: number;
  right: number;
  top: number;
  bottom: number;
  range: number;
};
type Model = { x: number; y: number; z: number; r: number; faces: Face[] };
const models: Model[] = [];
let seed = 763;
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
const tau = 2 * Math.PI;
function model(x: number, y: number, z: number, r: number) {
  const faces: Face[] = [];
  models.push({ x, y, z, r, faces });
  function facet(ink: string, ...points: Vertex[]) {
    faces.push({
      ink,
      left: Math.min(...points.map((p) => p[0])),
      right: Math.max(...points.map((p) => p[0])),
      top: Math.min(...points.map((p) => p[1])),
      bottom: Math.max(...points.map((p) => p[1])),
      range: 1 + (z + Math.max(...points.map((p) => p[2]))) / 940,
      // Depth is fixed. Only camera translation changes between frames.
      points: points.map(([x, y, dz]): Vertex => {
        const k = 940 / (940 + z + dz);
        return [x * k, y * k, k];
      }),
      z: points.reduce((s, p) => s + p[2], 0) / points.length,
    });
  }
  function pillar(
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    tip: number,
    lean: number,
    palette: string[],
    sides = 6,
  ) {
    const ring = (i: number, top: boolean): Vertex => {
      const a = (tau * i) / sides + 0.23,
        s = top ? tip : r;
      return [
        x + Math.cos(a) * s + (top ? lean : 0),
        y - (top ? h : 0),
        z + Math.sin(a) * s,
      ];
    };
    for (let i = 0; i < sides; i++) {
      const a = ring(i, false),
        b = ring(i + 1, false),
        c = ring(i + 1, true),
        d = ring(i, true);
      facet(palette[i % palette.length], a, b, c, d);
      if (tip) facet(palette[0], d, c, [x + lean, y - h, z]);
    }
  }
  return { facet, pillar };
}
const stone = [
  "#bc7891",
  "#a85b73",
  "#623f69",
  "#855274",
  "#563865",
  "#493358",
];
const ice = ["#cbfdff", "#74e7f5", "#468ccd", "#6ed3f1", "#416cbb", "#454486"];
const jade = ["#64c9ab", "#2b99a4", "#236183", "#347b84", "#254865", "#20395c"];
const violet = [
  "#ae92fb",
  "#7271c3",
  "#566ab0",
  "#623f95",
  "#3d397c",
  "#2d2357",
];
// Basalt shelves support wind-bent palms, needle ice and broken arcades.
for (let row = 0; row < 2; row++) {
  const z = row ? 690 : 1620;
  for (let x = -600; x < 12400; x += 420 + random() * 740) {
    const y = 1120 + random() * 740;
    const { pillar, facet } = model(x, y, z, 1070);
    if (x < 3600) {
      pillar(0, 560, 0, 310, 560, 170, 0, jade);
      for (let j = 0; j < 4; j++) {
        const px = random() * 250 - 125,
          h = 230 + random() * 340,
          lean = random() * 180 - 90;
        pillar(px, 0, 0, 22, h, 9, lean, jade);
        for (let k = 0; k < 9; k++) {
          const a = (k * tau) / 9,
            dx = Math.cos(a) * 180,
            dz = Math.sin(a) * 180;
          const base: Vertex = [px + lean, -h, 0],
            end: Vertex = [base[0] + dx, -h + 100 * random(), dz];
          for (const sign of [-1, 1])
            facet(
              sign === 1 ? "#216879" : "#2e9381",
              base,
              [
                base[0] + dx * 0.48 - sign * dz * 0.16,
                -h - 62,
                dz * 0.48 + sign * dx * 0.16,
              ],
              end,
              [base[0] + dx * 0.53, -h - 78, dz * 0.53],
            );
        }
      }
    } else if (x > 9180) {
      for (let j = 0; j < 8; j++)
        pillar(
          j * 70 - 240,
          440,
          random() * 300,
          65 + random() * 94,
          500 + random() * 860,
          0,
          random() * 450 - 225,
          ice,
        );
    } else {
      const h = 320 + random() * 520;
      for (const px of [-180, 180]) {
        pillar(px, 550, 0, 104, h + 550, 66, 0, stone, 8);
        for (let k = 0; k < 3; k++)
          pillar(
            px,
            -h + k * 33,
            0,
            102 - k * 12,
            24,
            102 - k * 12,
            0,
            stone,
            8,
          );
      }
      for (let k = 0; k < 13; k++) {
        const arc = (i: number, r: number): Vertex => [
          Math.cos((i * Math.PI) / 13) * r,
          -h - Math.sin((i * Math.PI) / 13) * r,
          -42,
        ];
        facet(
          k % 2 ? "#995779" : "#c97374",
          arc(k, 134),
          arc(k, 230),
          arc(k + 1, 230),
          arc(k + 1, 134),
        );
      }
    }
  }
}
for (let x = 0; x < 12100; x += 540) {
  for (const y of [1830, 3520, 4660]) {
    const { pillar } = model(x, y, 520 + random() * 740, 930);
    for (let j = 0; j < 7; j++)
      pillar(
        j * 70 - 215,
        0,
        random() * 200,
        48 + random() * 80,
        (y === 1830 ? -1 : 1) * (170 + random() * 540),
        0,
        random() * 320 - 160,
        y > 4000 ? stone : j % 3 ? violet : ice,
      );
  }
}
models.sort((a, b) => b.z - a.z);
for (const m of models) m.faces.sort((a, b) => b.z - a.z);
export function vista(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  t: number,
) {
  const f = 940,
    scale = Math.max(w / 1460, h / 845);
  c.save();
  c.translate(w / 2, h / 2);
  c.scale(scale, scale);
  const halfW = w / scale / 2,
    halfH = h / scale / 2;
  for (const m of models) {
    const u = m.x - x,
      v = m.y - y,
      k = f / (f + m.z);
    if (Math.abs(u) * k > halfW + m.r * k || Math.abs(v) * k > halfH + m.r * k)
      continue;
    c.globalAlpha = m.z > 1300 ? 0.32 : 0.61;
    for (const face of m.faces) {
      if (
        u + face.left > halfW * face.range ||
        u + face.right < -halfW * face.range ||
        v + face.top > halfH * face.range ||
        v + face.bottom < -halfH * face.range
      )
        continue;
      c.beginPath();
      for (let i = 0; i < face.points.length; i++) {
        const p = face.points[i];
        c.lineTo(u * p[2] + p[0], v * p[2] + p[1]);
      }
      c.fillStyle = face.ink;
      c.fill();
    }
  }
  // Bank through the valley in formation. Each wing has two hinged sections.
  if (y < 1480) {
    c.globalAlpha = Math.min(0.84, (1480 - y) / 360);
    for (let i = 0; i < 7; i++) {
      const z = 900 + Math.sin(i + t * 0.0003) * 340,
        k = f / (f + z);
      const px = ((t * 0.092 + 4500 - x * 0.52 - i * 42 + 12000) % 2400) - 1200;
      const py = (340 - y) * k + Math.sin(i * 1.6 + t * 0.001) * 34 + i * 12;
      const angle = Math.sin(t * 0.005 + i * 1.3);
      c.save();
      c.translate(px, py);
      c.scale(k, k);
      c.rotate(0.17 * Math.sin(t * 0.001 + i));
      for (const d of [-1, 1]) {
        c.beginPath();
        c.moveTo(7, 0);
        c.lineTo(19 * d, -13 + angle * 14);
        c.lineTo(39 * d, -4 + angle * 27);
        c.lineTo(18 * d, -5 + angle * 14);
        c.lineTo(-7, 4);
        c.fillStyle = "#352552";
        c.fill();
      }
      c.restore();
    }
  }
  c.restore();
}
