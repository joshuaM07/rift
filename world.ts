import {sculpt} from "./frontiers.ts";
import { station } from "./station.ts";
export const W = 11520,
  H = 4608;
export type Place = { x: number; y: number };
export const vents = [
  [630, 360, 3100],
  [4170, 420, 3900],
  [7160, 980, 4190],
  [10060, 440, 3020],
];
export const gates = [
  { x: 260, y: 654 },
  { x: 10860, y: 4050 },
  { x: 11240, y: 660 },
  { x: 550, y: 4070 },
];
export const spawnPads = [
  [146, 420],
  [1454, 436],
  [2620, 840],
  [3850, 728],
  [5290, 852],
  [6220, 480],
  [7510, 980],
  [8690, 900],
  [9660, 736],
  [11240, 704],
  [940, 2552],
  [3280, 3100],
  [5410, 2480],
  [8180, 2932],
  [10730, 2536],
  [2460, 4160],
  [6310, 4072],
  [9190, 4140],
];
export function zone(x: number, y: number) {
  if(x>4250 && x<5170 && y<690)return "GALE PASS";
  if (y > 3460)
    return x < 3600 ? "ROOT CRYPT" : x < 7900 ? "CALDERA" : "GLASS SEA";
  if (y > 1700)
    return x < 2300
      ? "SINKHOLES"
      : x < 4800
        ? "DRIFT MINE"
        : x < 7100
          ? "CATACOMBS"
          : x < 9550
            ? "BLUE CHOIR"
            : "ICE CAVES";
  return x < 2080
    ? "BANYAN"
    : x < 3620
      ? "SKY WRECK"
      : x < 5540
        ? "HIGHWIRE"
        : x < 7100
          ? "SUN TEMPLE"
          : x < 9250
            ? "ORRERY"
            : "FROSTFALL";
}
const templates: Uint8Array[] = [];
export function build(cells: Uint8Array, arena = 0) {
  const template = templates[arena];
  if (template) {
    cells.set(template);
    return;
  }
  const stride = W / 4;
  function box(x: number, y: number, w: number, h: number, v = 1) {
    for (let j = Math.max(0, y >> 2); j < Math.min(H, y + h) / 4; j++)
      cells.fill(
        v,
        j * stride + Math.max(0, x >> 2),
        j * stride + Math.min(stride, (x + w) >> 2),
      );
  }
  function oval(x: number, y: number, w: number, h: number, v = 1) {
    for (
      let j = Math.max(0, Math.ceil((y - h) / 4));
      j < Math.min(H, y + h) / 4;
      j++
    ) {
      const a = w * Math.sqrt(1 - ((4 * j - y) / h) ** 2);
      box(x - a, j * 4, a * 2, 4, v);
    }
  }
  function path(v: number, r: number, ...p: number[]) {
    for (let i = 2; i < p.length; i += 2) {
      const x = p[i - 2],
        y = p[i - 1],
        dx = p[i] - x,
        dy = p[i + 1] - y,
        n = Math.ceil(Math.hypot(dx, dy) / Math.min(28, r * 0.6));
      for (let k = 0; k <= n; k++)
        oval(x + (k * dx) / n, y + (k * dy) / n, r, r, v);
    }
  }
  const cut = (r: number, ...p: number[]) => path(0, r, ...p);
  const ridge = (r: number, ...p: number[]) => path(1, r, ...p);
  if(arena>=2){sculpt(arena,box,oval,ridge,cut);templates[arena]=cells.slice();return}
  if (arena) {
    station(box, oval, ridge, cut);
    templates[arena] = cells.slice();
    return;
  }
  // Bedrock and winding galleries. Cut the lower loop before placing its cover.
  for (let x = 0; x < W; x += 4) {
    const y =
      1580 +
      150 * Math.sin(x / 370) +
      82 * Math.cos(x / 113) +
      30 * Math.sin(x / 41);
    box(x, y, 4, H);
  }
  cut(
    182,
    220,
    2050,
    1280,
    2300,
    1910,
    1890,
    2710,
    2350,
    3660,
    2010,
    4480,
    2460,
    5520,
    2160,
    6480,
    2420,
    7470,
    1920,
    8270,
    2330,
    9400,
    1940,
    9970,
    2320,
    11180,
    2060,
  );
  cut(
    164,
    410,
    4080,
    1120,
    3700,
    2490,
    4060,
    3530,
    3670,
    4350,
    4090,
    5570,
    3760,
    6560,
    4060,
    7580,
    3700,
    9200,
    4090,
    10180,
    3570,
    10920,
    4080,
  );
  for (const [x, top, bottom] of vents) cut(139, x, top, x, bottom);
  // Sinkholes and blind root tunnels
  oval(940, 2670, 770, 580, 0);
  cut(145, 630, 3010, 1280, 3350, 1110, 3750);
  cut(114, 1910, 1220, 1910, 2600, 2440, 2880, 2170, 3960);
  ridge(69, 1160, 1900, 1100, 2210, 1420, 2310);
  ridge(54, 520, 2880, 920, 2780, 1200, 3000);
  // Mine trestles over a funnel
  oval(3340, 2930, 1050, 880, 0);
  cut(110, 3100, 1160, 3350, 2170);
  box(2420, 2650, 660, 72);
  box(3550, 2600, 590, 64);
  ridge(46, 2890, 2690, 2550, 3040);
  ridge(58, 3670, 3620, 3370, 3420, 2920, 3480);
  // Rectilinear crypt with offset doors and two roof exits
  box(4720, 2040, 2130, 1440, 0);
  box(4840, 2420, 270, 720);
  box(4970, 2760, 940, 96);
  box(5640, 1990, 96, 510);
  box(6130, 2440, 780, 108);
  box(6100, 2840, 112, 700);
  box(6470, 2960, 420, 80);
  box(5330, 3110, 550, 92);
  cut(94, 5360, 1400, 5360, 2180);
  cut(92, 6560, 1270, 6560, 2310);
  cut(125, 5680, 3390, 5460, 3780);
  cut(145, 6490, 3340, 6900, 3940);
  oval(4740, 3900, 560, 466, 0);
  oval(7210, 3860, 680, 530, 0);
  // Cathedral and branching ice tubes
  oval(8250, 2740, 1000, 880, 0);
  for (const [x, y] of [
    [7650, 2530],
    [8030, 2170],
    [8680, 2690],
    [8960, 2280],
  ])
    ridge(68, x, y, x + 150, y - 880);
  ridge(76, 7790, 3660, 8020, 3160);
  ridge(102, 8870, 3400, 8630, 3050);
  cut(120, 8390, 1290, 8230, 2240);
  cut(130, 8420, 3490, 9120, 4010);
  cut(
    148,
    9090,
    2760,
    9750,
    3080,
    10720,
    2420,
    11240,
    2810,
    10460,
    3290,
    10180,
    3610,
  );
  cut(108, 11190, 1170, 10720, 2030);
  cut(98, 11240, 2810, 11200, 3790, 10860, 4050);
  // Banyan forks and the ribs of a split airship
  ridge(93, 1360, 1650, 1190, 1230, 1350, 820, 1240, 490);
  ridge(52, 1270, 1030, 880, 720, 810, 720);
  ridge(60, 1270, 1240, 1640, 940, 1740, 940);
  ridge(48, 1280, 630, 1010, 340, 880, 340);
  oval(290, 1130, 290, 145);
  box(44, 700, 424, 88);
  ridge(55, 2200, 760, 2480, 1150, 3030, 1150, 3360, 990, 3500, 700);
  box(2230, 840, 542, 56);
  box(2980, 840, 430, 56);
  box(2510, 240, 44, 600);
  box(3100, 460, 36, 380);
  box(2320, 400, 392, 32);
  // Two wind-carved ledges and a split shelter below the slipstream.
  ridge(29,4330,560,4500,583,4670,555);
  ridge(28,4820,562,4940,586,5100,552);
  ridge(24,4390,268,4520,221,4570,252);
  oval(4730,678,78,33);
  // Broken span across the thermal
  ridge(84, 3800, 1660, 3870, 810);
  ridge(66, 5250, 1710, 5300, 920);
  box(3790, 852, 640, 44);
  box(4600, 852, 770, 44);
  box(4080, 832, 192, 92, 0);
  box(3890, 698, 90, 160, 0);
  oval(4740, 1290, 180, 72);
  // Ziggurat with internal switchbacks
  for (let i = 0; i < 6; i++)
    box(5580 + i * 112, 1480 - i * 200, 1330 - i * 224, 240);
  box(5650, 1320, 850, 168, 0);
  box(6320, 930, 180, 480, 0);
  box(5970, 900, 700, 156, 0);
  box(5940, 690, 166, 350, 0);
  box(5470, 1320, 300, 168, 0);
  box(6530, 900, 400, 156, 0);
  // Breached annulus, orbital hub and launch ledges
  oval(8330, 850, 684, 676);
  oval(8330, 850, 595, 586, 0);
  cut(110, 7560, 600, 8120, 900, 9170, 630);
  cut(102, 8120, 1570, 8420, 1010, 8650, 100);
  oval(8330, 850, 145, 146);
  box(8070, 1120, 382, 44);
  // Slalom runs and knife edges
  ridge(85, 9290, 1480, 9560, 800);
  ridge(65, 9680, 820, 9820, 1240);
  ridge(60, 10260, 1080, 10920, 630, 10980, 360);
  ridge(53, 10660, 1400, 11480, 960);
  ridge(47, 10190, 380, 10540, 550);
  for (const [x, y] of spawnPads) {
    box(x - 128, y, 264, 76);
    if (x === 7510) box(x - 116, y - 82, 232, 82, 0);
  }
  box(536, 2700, 188, 280, 0);
  // Sealed geodes. The thin skin faces the nearest gallery.
  cut(69, 1300, 3000, 1520, 3180);
  cut(65, 4250, 3000, 4400, 3000);
  cut(68, 9780, 2510, 10060, 2510);
  for (const { x, y } of geodes) oval(x, y, 96, 78, 0);
  templates[arena] = cells.slice();
}
export const geodes = [
  { x: 1730, y: 3180 },
  { x: 4610, y: 3000 },
  { x: 9570, y: 2510 },
];
// Select one cache per district each round.
const choose = <T>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const sites = [
  [
    [870, 610],
    [1600, 836],
  ],
  [
    [2720, 1050],
    [3170, 720],
  ],
  [
    [4790, 1180],
    [4360, 800],
  ],
  [
    [6130, 1430],
    [6240, 990],
  ],
  [
    [8300, 650],
    [8200, 1060],
  ],
  [
    [10800, 590],
    [10500, 810],
  ],
  [
    [2790, 2580],
    [3730, 2540],
  ],
  [
    [5880, 3400],
    [6630, 2880],
  ],
  [
    [7800, 3390],
    [9730, 3110],
  ],
];
export function loot() {
  const drops = sites.map((pool) => {
    const [x, y] = choose(pool);
    return { x, y, g: choose([1, 2, 3]), wait: 0 };
  });
  for (const pool of [
    [
      [300, 2650],
      [1640, 2520],
    ],
    [
      [2940, 3350],
      [3800, 3230],
    ],
    [
      [4850, 4090],
      [7260, 4100],
    ],
    [
      [11160, 2840],
      [10560, 3240],
    ],
  ]) {
    const [x, y] = choose(pool);
    drops.push({ x, y, g: 6, wait: 0 });
  }
  drops.push({ ...choose(geodes), g: choose([4, 5]), wait: 0 });
  return drops;
}
export function vaults() {
  return [
    choose([
      [980, 3790],
      [3260, 3680],
      [4750, 4200],
    ]),
    choose([
      [5940, 2680],
      [8480, 3410],
      [11200, 3550],
    ]),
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
