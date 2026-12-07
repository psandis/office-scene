// The plan of the traffic of this street, worked out once from the days of the people: when someone is on the crossing,
// and when the vehicles of the people use the lanes, the traffic leaves room.
import { stateAt } from "../brain/itinerary";
import { people, vehicles } from "../brain/story";
import { carModels } from "../carModels";
import cars from "../config/cars.json";
import surroundings from "../config/surroundings.json";
import { planTraffic } from "./plan";

const { road, crosswalkX, extent, traffic } = surroundings;
export const LIMIT = extent.x - 4;
export const lanes = [{ z: road.lanes[0], dir: 1 }, { z: road.lanes[1], dir: -1 }];
export const zone = {
  x: [crosswalkX - traffic.crossHalf, crosswalkX + traffic.crossHalf],
  z: [road.z[0] - 1.8, road.z[1] + 1.8],
};
const inZone = (x, z) => x >= zone.x[0] && x <= zone.x[1] && z >= zone.z[0] && z <= zone.z[1];

// The intervals of the day, in seconds, in which someone is on the crossing (or about to be), merged.
export function crossingBusy() {
  const found = [];
  for (const person of people) {
    for (const leg of person.timeline.legs) {
      if (leg.kind !== "walk") continue;
      const xs = leg.points.map((p) => p[0]);
      const zs = leg.points.map((p) => p[2]);
      if (Math.max(...xs) < zone.x[0] || Math.min(...xs) > zone.x[1] || Math.max(...zs) < zone.z[0] || Math.min(...zs) > zone.z[1]) continue;
      let from = null;
      for (let t = leg.start; t <= leg.start + leg.seconds + 0.25; t += 0.25) {
        const [x, , z] = stateAt(person.timeline, t).position;
        if (inZone(x, z)) from ??= t;
        else if (from !== null) { found.push([from, t]); from = null; }
      }
      if (from !== null) found.push([from, leg.start + leg.seconds]);
    }
  }
  found.sort((a, b) => a[0] - b[0]);
  const merged = [];
  for (const [a, b] of found) {
    const last = merged.at(-1);
    if (last && a <= last[1] + traffic.margins.before) last[1] = Math.max(last[1], b);
    else merged.push([a, b]);
  }
  return merged;
}

// The times at which the vehicles of the people use each lane: the arrival of a car, its leaving, the visits of the bus.
export function reservedWindows() {
  const windows = [[], []];
  const m = traffic.vehicleMargin;
  for (const vehicle of vehicles) {
    const legs = vehicle.timeline.legs;
    const blocks = [];
    let block = [];
    for (const leg of legs) {
      const parked = leg.kind === "stay" && leg.seconds > 600;
      if (leg.kind === "away" || parked) {
        if (block.length) blocks.push(block);
        block = [];
      } else block.push(leg);
    }
    if (block.length) blocks.push(block);
    const lane = vehicle.bus ? 0 : 1;
    for (const b of blocks) windows[lane].push([b[0].start - m, b.at(-1).start + b.at(-1).seconds + m]);
  }
  return windows;
}

export const busy = crossingBusy();
export const reserved = reservedWindows();
export const world = planTraffic({
  busy, reserved, lanes, limit: LIMIT, crossX: crosswalkX, p: traffic,
  models: carModels.map((m) => m.id), colors: cars.colors,
});
