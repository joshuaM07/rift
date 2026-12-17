// Eclipse Station. The upper rail feeds a breached reactor, and the return
// route runs through the cargo locks beneath it.
export const pads = [
  [320, 932],
  [1360, 752],
  [2490, 1184],
  [3540, 680],
  [4670, 1440],
  [5770, 2000],
  [6900, 1192],
  [8160, 900],
  [9500, 672],
  [10920, 1240],
  [9800, 2512],
  [8580, 3320],
  [7050, 2976],
  [5750, 3672],
  [4200, 2900],
  [2960, 3512],
  [1590, 2736],
  [490, 3856],
];
export const lifts = [
  [1930, 560, 3910],
  [4490, 490, 3670],
  [7340, 480, 3640],
  [10260, 620, 3890],
];
export const doors = [
  { x: 160, y: 884 },
  { x: 10960, y: 3890 },
  { x: 11010, y: 1192 },
  { x: 380, y: 3808 },
];
export const stops = [
  [800, 690],
  [1690, 1040],
  [2500, 1610],
  [3290, 2120],
  [4240, 2460],
  [5250, 2670],
  [6060, 2080],
  [6850, 1580],
  [7960, 1160],
  [8990, 1170],
];
export const coils = [
  [1060, 800],
  [2810, 1910],
  [4060, 2410],
  [5780, 2300],
  [6740, 1660],
  [8260, 1190],
  [9670, 2220],
  [8600, 3630],
  [3520, 3640],
];
export const phase = (t: number, i: number) => (t + 37 * i) % 180;
export const crystals = [
  [570, 860],
  [1290, 1630],
  [2410, 1440],
  [3180, 2550],
  [4150, 790],
  [5270, 2310],
  [5900, 1930],
  [7050, 2720],
  [7800, 630],
  [9220, 1140],
  [10730, 2390],
  [9060, 3850],
  [5060, 3720],
  [970, 3420],
].flatMap(([x, y]) => [0, 1, 2].map((i) => ({ x: x + i * 90, y: y - 20 * i })));
export const caches = [
  { x: 1240, y: 2200 },
  { x: 3910, y: 3900 },
  { x: 9420, y: 3000 },
];
export function sectorName(x: number, y: number) {
  if(x>720 && x<1750 && y<570)return "NULL CHAMBER";
  return y > 3400
    ? x < 4600
      ? "SCRAP LINE"
      : x < 7900
        ? "KEEL"
        : "DRY DOCK"
    : x < 1900
      ? "FERRY BAY"
      : x < 4500
        ? "UPLINK"
        : x < 7350
          ? "REACTOR"
          : x < 10260
            ? "SOLAR FARM"
            : "AIRLOCK";
}
export function supplies() {
  const slots = [
    [810, 1300],
    [1350, 2620],
    [2290, 2990],
    [3290, 790],
    [4080, 3060],
    [5200, 1510],
    [6140, 2720],
    [6910, 1090],
    [8000, 2210],
    [8760, 3210],
    [9100, 550],
    [11020, 1850],
    [10850, 3750],
    [6900, 3790],
    [2950, 3410],
    [630, 3700],
  ];
  for (let i = slots.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [slots[i], slots[j]] = [slots[j], slots[i]];
  }
  const result = slots
    .slice(0, 13)
    .map(([x, y], i) => ({
      x,
      y,
      g: i < 4 ? 6 : 1 + Math.floor(Math.random() * 3),
      wait: 0,
    }));
  result.push({
    ...caches[Math.floor(Math.random() * 3)],
    g: Math.random() < 0.5 ? 4 : 5,
    wait: 0,
  });
  return result;
}
export function locks() {
  return [
    [340, 1730],
    [10860, 3250],
  ].map(([x, y]) => ({
    x,
    y,
    owner: 0,
    step: 0,
    ready: 0,
    until: 0,
    code: "",
  }));
}
type Box = (x: number, y: number, w: number, h: number, v?: number) => void;
type Stroke = (r: number, ...points: number[]) => void;
export function station(box: Box, oval: Box, ridge: Stroke, cut: Stroke) {
  // Broken magnetic bottle. Top and bottom hatches both open to space.
  box(750,172,345,38);box(1320,172,390,38);
  box(800,515,238,44);box(1460,515,250,44);
  box(1200,355,48,204);
  // Open hangars with service hatches and angled launch ramps.
  box(0, 700, 300, 24);
  box(0, 932, 605, 76);
  ridge(41, 580, 974, 840, 1170);
  box(0, 1780, 1460, 76);
  box(500, 1290, 75, 505);
  box(860, 1350, 510, 64);
  box(0, 2500, 760, 90);
  ridge(58, 600, 2490, 1000, 2800, 1610, 2800);
  box(840, 3200, 910, 68);
  box(1050, 2920, 70, 300);
  box(0, 3856, 840, 66);
  box(0, 4240, 1650, 368);
  // Forked comms antenna and the broken, descending tramway.
  ridge(52, 2210, 730, 2450, 1180, 2760, 620);
  box(2220, 1184, 710, 64);
  box(2050, 1790, 680, 66);
  ridge(45, 3060, 270, 3060, 1150, 3650, 1560);
  box(2900, 850, 700, 60);
  box(3320, 1580, 780, 58);
  box(2230, 2300, 700, 70);
  box(2870, 2040, 66, 310);
  ridge(45, 3480, 1740, 3750, 2060, 4280, 2060);
  box(2100, 3100, 750, 66);
  box(2860, 2710, 530, 68);
  box(3680, 3110, 600, 76);
  ridge(45, 2470, 4110, 2860, 3710);
  // Reactor has two shells with deliberately offset breaches.
  oval(5780, 2280, 1220, 1200);
  oval(5780, 2280, 1124, 1104, 0);
  cut(192, 4410, 2310, 5050, 2310);
  cut(180, 6610, 1690, 7190, 1350);
  cut(165, 5520, 800, 5890, 1650);
  cut(165, 6060, 3020, 6310, 3630);
  oval(5780, 2280, 715, 690);
  oval(5780, 2280, 630, 610, 0);
  cut(134, 4900, 2490, 5490, 2720);
  cut(143, 6100, 2180, 6660, 1880);
  cut(118, 5600, 1320, 5790, 1880);
  box(5440, 2490, 560, 48);
  box(5610, 2000, 328, 52);
  ridge(48, 4710, 650, 5200, 760, 5370, 380);
  box(6070, 620, 800, 72);
  // Solar collectors, tall diagonal rows with two maintenance corridors.
  for (let i = 0; i < 4; i++) {
    const x = 7540 + i * 650,
      y = 540 + i * 110;
    ridge(54, x, y, x + 480, y + 850);
    ridge(50, x + 400, 1990, x, 2850);
    box(x - 50, 2860, 340, 60);
  }
  cut(130, 7480, 1150, 10080, 1170);
  cut(115, 7550, 2210, 10000, 2210);
  box(10400, 680, 680, 60);
  box(10760, 1240, 760, 64);
  box(10470, 1960, 780, 76);
  box(11090, 2010, 70, 630);
  box(10390, 2560, 330, 80);
  box(10600, 3350, 920, 64);
  box(10500, 3940, 850, 60);
  ridge(55, 10490, 3980, 10750, 4230, 11480, 4230);
  // Freight containers and service passage along the belly.
  for (const [x, y, w] of [
    [2170, 4080, 1090],
    [3470, 4260, 720],
    [4700, 3910, 740],
    [5580, 4180, 1390],
    [7590, 3980, 720],
    [8490, 4100, 1440],
  ]) {
    box(x, y, w, 480);
    box(x + 72, y + 72, w - 144, 284, 0);
    box(x + 155, y - 10, 138, 124, 0);
  }
  for (const [x, y] of pads) {
    box(x - 155, y, 310, 68);
    box(x - 125, y - 116, 250, 116, 0);
  }
  for (const [x, t, b] of lifts) box(x - 98, t, 196, b - t, 0);
  for (const { x, y } of caches) {
    box(x - 140, y - 146, 280, 292);
    oval(x, y, 96, 86, 0);
  }
}
