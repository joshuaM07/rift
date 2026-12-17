import {sites,nodes} from "./frontiers.ts";
const routes=sites.map(row=>row.slice(0,11).map(([x,y])=>[x,y-100]));
import { stops, crystals } from "./station.ts";
// Each stop is followed by a short flight to the next landmark.
const frontier = [
  [930, 210],
  [1630, 720],
  [2800, 660],
  [4070, 650],
  [5270, 630],
  [6200, 340],
  [7510, 800],
  [8290, 582],
  [9650, 560],
  [10500, 715],
];
export const radius = 180,
  period = 420,
  capture = 80;
export function beacon(t: number, arena = 0) {
  const route = arena>=2?routes[arena]:arena ? stops : frontier;
  const i = Math.floor(t / period) % route.length;
  const [x, y] = route[i],
    [nx, ny] = route[(i + 1) % route.length];
  return { x, y, nx, ny, left: period - (t % period) };
}
// Floating volatile shards are tethered in threes. Only fuses cross the wire.
export const shards = [
  [410, 510, 76, -34],
  [1300, 250, 90, 0],
  [2620, 1020, 88, 0],
  [4750, 770, 92, 0],
  [5850, 1410, 92, 0],
  [7480, 450, 83, 20],
  [8210, 1030, 83, 0],
  [10100, 625, 82, 20],
  [836, 2440, 89, 0],
  [3200, 2990, 86, 0],
  [5620, 2600, 92, 0],
  [8180, 2840, 88, 0],
  [10400, 2590, 76, -42],
  [7030, 3850, 88, 0],
].flatMap(([x, y, dx, dy]) =>
  [0, 1, 2].map((i) => ({ x: x + i * dx, y: y + i * dy })),
);
export type Fuse = { index: number; id: number; left: number };
function indexShards(shards: typeof crystals) {
  const sectors = new Map<number, number[]>();
  const sector = (x: number, y: number) => (x >> 8) + (y >> 8) * 64;
  for (const [i, p] of shards.entries()) {
    for (let x = (p.x - 19) >> 8; x <= (p.x + 19) >> 8; x++)
      for (let y = (p.y - 19) >> 8; y <= (p.y + 19) >> 8; y++) {
        const key = x + y * 64;
        sectors.set(key, [...(sectors.get(key) || []), i]);
      }
  }
  return function (x: number, y: number) {
    return sectors
      .get(sector(x, y))
      ?.find((i) => (shards[i].x - x) ** 2 + (shards[i].y - y) ** 2 < 17 ** 2);
  };
}
export const contact = indexShards(shards),
  stationContact = indexShards(crystals);
export const extraContacts=nodes.map(indexShards);
