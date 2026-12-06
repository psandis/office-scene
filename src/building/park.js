// Where the things of the park stand, as plain numbers, kept clear of the paths, the ponds and the road, so that
// the drawing and the tests of what may stand where use the same places.
import surroundings from "./config/surroundings.json";
import { seeded } from "./brain/random";

const { park } = surroundings;
const inRect = (x, z, r, pad) => x > r.x[0] - pad && x < r.x[1] + pad && z > r.z[0] - pad && z < r.z[1] + pad;
const inPond = (x, z, p, pad) => ((x - p.x) / (p.rx + pad)) ** 2 + ((z - p.z) / (p.rz + pad)) ** 2 < 1;
const BUILDING = { x: [-19, 19], z: [-8, 8] };

export const free = (x, z, pad) =>
  z > -9 - pad &&
  !park.paths.some((r) => inRect(x, z, r, pad)) && !park.ponds.some((p) => inPond(x, z, p, pad)) && !inRect(x, z, BUILDING, pad + 2);

function scatter(count, seed, pad, make) {
  const random = seeded(seed);
  const items = [];
  let guard = 0;
  while (items.length < count && guard++ < count * 60) {
    const zone = park.zones[Math.floor(random() * park.zones.length)];
    const x = zone.x[0] + random() * (zone.x[1] - zone.x[0]);
    const z = zone.z[0] + random() * (zone.z[1] - zone.z[0]);
    if (free(x, z, pad)) items.push(make(x, z, random));
  }
  return items;
}

const kinds = { spruce: ["#24502c", "#2f6034", "#1f4a30"], birch: ["#7da23c", "#93ad41", "#6c9438"] };
const bushColors = ["#40692b", "#567c30", "#35602f"];
const pick = (list, r) => list[Math.floor(r() * list.length) % list.length];

export const trees = () => scatter(park.treeCount, 11, 1.6, (x, z, r) => {
  const birch = r() < 0.32;
  return { x, z, birch, scale: 0.75 + r() * 0.7, turn: r() * 6.28, color: pick(birch ? kinds.birch : kinds.spruce, r) };
});
export const bushes = () => scatter(park.bushCount, 23, 0.9, (x, z, r) => ({ x, z, scale: 0.5 + r() * 0.7, turn: r() * 6.28, color: pick(bushColors, r) }));
export const rocks = () => scatter(14, 29, 0.9, (x, z, r) => ({ x, z, scale: 0.15 + r() ** 3 * 0.9, turn: r() * 6.28, color: "#8d8a82" }));

// Flowers grow in patches of one colour, as in the meadow of the landing page.
export function flowers() {
  const { perPatch, spread, scale, clearOfPaths } = park.flowerPatch;
  const patches = scatter(Math.round(park.flowerCount / perPatch), park.seeds.flowers, clearOfPaths, (x, z, r) => ({ x, z, color: pick(park.flowerColors, r) }));
  const random = seeded(park.seeds.flowerSpread);
  return patches.flatMap((patch) => Array.from({ length: perPatch }, () => {
    const x = patch.x + (random() - 0.5) * spread;
    const z = patch.z + (random() - 0.5) * spread;
    return { x, z, turn: random() * 6, scale: scale[0] + random() * (scale[1] - scale[0]), color: patch.color };
  })).filter((f) => free(f.x, f.z, 0.2));
}
