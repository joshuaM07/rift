export const W = 6400,
  H = 2560;
export type Place = { x: number; y: number };
export const shafts = [
  [540, 1710, 2660, 3790, 4710, 5890],
  [990, 2120, 3290, 4310, 5370, 6170],
  [350, 1420, 2420, 3670, 4880, 5710],
];
export const levels = [940, 1500, 2070];
export const gates = [
  { x: 240, y: 659 },
  { x: 5950, y: 2359 },
  { x: 6060, y: 559 },
  { x: 680, y: 2359 },
];
export const chambers = [820, 3030, 5220];
export const spawnPads = [
  [146, 420],
  [1454, 436],
  [2850, 408],
  [5030, 584],
  [3990, 756],
  [6200, 600],
  [1920, 1500],
  [4750, 1500],
  [3500, 1500],
  [830, 2072],
  [5480, 2072],
];
// Center, elevation, half-width and depth. Vary the skyline and leave flight lanes.
const islands = [
  [146, 420, 132, 138],
  [224, 700, 190, 102],
  [496, 266, 148, 91],
  [828, 572, 216, 170],
  [1110, 780, 108, 94],
  [1454, 436, 248, 165],
  [1610, 192, 98, 66],
  [1900, 666, 159, 118],
  [2240, 380, 114, 366],
  [2430, 640, 112, 150],
  [2850, 408, 196, 93],
  [3080, 748, 248, 176],
  [3370, 548, 100, 378],
  [3630, 222, 204, 114],
  [3990, 756, 136, 200],
  [4180, 442, 86, 442],
  [4480, 650, 134, 162],
  [4710, 302, 200, 128],
  [5030, 584, 182, 112],
  [5360, 768, 133, 182],
  [5520, 390, 152, 160],
  [5880, 190, 100, 85],
  [6150, 600, 248, 270],
  [195, 1310, 142, 66],
  [1350, 1216, 92, 134],
  [2420, 1308, 186, 68],
  [3140, 1268, 160, 100],
  [4040, 1344, 120, 96],
  [5240, 1232, 164, 124],
  [6170, 1316, 112, 90],
  [470, 1884, 184, 80],
  [1680, 1836, 112, 66],
  [2690, 1924, 132, 84],
  [3930, 1796, 161, 74],
  [5020, 1884, 120, 108],
  [5840, 1852, 114, 76],
];
export function build(cells: Uint8Array) {
  const row = W / 4;
  for (const [cx, y, r, h] of islands)
    for (let j = 0; j < h; j += 4) {
      const span =
        r * (1 - 0.68 * (j / h) ** 2) +
        Math.sin(j * 0.12) * 6 +
        Math.sin(j * 0.037) * 10;
      const start = Math.ceil((y + j) / 4) * row;
      cells.fill(
        1,
        start + Math.max(0, Math.floor((cx - span) / 4)),
        start + Math.min(row, Math.ceil((cx + span) / 4)),
      );
    }
  for (let x = 0; x < W; x += 4) {
    const i = x / 4;
    for (let band = 0; band < 3; band++) {
      const center = shafts[band].find((c) => Math.abs(x - c) < 200);
      const top = Math.ceil(levels[band] / 4) * 4;
      const bottom =
        top + 116 + Math.sin(x * 0.009 + band) * 36 + Math.cos(x * 0.045) * 12;
      for (let y = top; y < bottom; y += 4) {
        if (center && Math.abs(x - center + Math.sin(y * 0.025) * 20) < 115)
          continue;
        cells[(y / 4) * row + i] = 1;
      }
    }
    // Geodes. A thin breakable shell separates each cache from the main passage.
    for (const c of chambers)
      if (Math.abs(x - c) < 188) {
        for (let y = 1636; y < 1920; y += 4) {
          const q = ((x - c) / 182) ** 2 + ((y - 1776) / 139) ** 2;
          if (q < 1 && q > 0.46) cells[(y / 4) * row + i] = 1;
        }
      }
    if (
      Math.abs(x - 1790) > 126 &&
      Math.abs(x - 4010) > 147 &&
      Math.abs(x - 5500) > 100
    )
      for (let y = 2400; y < H; y += 4) cells[(y / 4) * row + i] = 1;
  }
}
export function zone(x: number, y: number) {
  return y > 2090
    ? "EMBER FAULT"
    : y > 1010
      ? "THE HOLLOW"
      : x > 4290
        ? "FROSTLINE"
        : x > 2110
          ? "SUNSPIRE"
          : "WILD COAST";
}
export function vaults() {
  return [
    [865, 532],
    [2850, 368],
    [5520, 350],
    [1350, 1176],
    [4040, 1304],
    [4750, 1460],
    [2420, 2360],
  ].map(([x, y]) => ({
    x,
    y,
    owner: 0,
    step: 0,
    until: 0,
    ready: 0,
    code: "",
  }));
}
export function loot() {
  const sites = [
    [470, 224],
    [1140, 737],
    [1880, 625],
    [2240, 340],
    [3100, 706],
    [3650, 182],
    [4180, 402],
    [4700, 260],
    [5360, 727],
    [5900, 150],
    [200, 1270],
    [2400, 1268],
    [3150, 1228],
    [5240, 1192],
    [6150, 1276],
    [460, 1844],
    [1680, 1796],
    [2690, 1884],
    [3930, 1756],
    [5020, 1844],
    [5840, 1812],
    [1050, 2360],
    [3100, 2360],
    [4670, 2360],
  ];
  const drops = sites.map(([x, y], k) => ({
    x,
    y,
    g:
      k % 6 === 3
        ? 4 + Math.floor(Math.random() * 2)
        : 1 + Math.floor(Math.random() * 3),
    wait: 0,
  }));
  for (const x of chambers)
    drops.push({ x, y: 1810, g: 4 + Math.floor(Math.random() * 2), wait: 0 });
  for (const [x, y] of [
    [380, 660],
    [1950, 902],
    [3320, 510],
    [5650, 902],
    [930, 1460],
    [2730, 1460],
    [4940, 1460],
    [750, 2360],
    [3520, 2360],
    [5820, 2360],
  ])
    drops.push({ x, y, g: 6, wait: 0 });
  return drops;
}
