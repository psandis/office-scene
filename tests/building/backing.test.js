import { describe, expect, it } from "vitest";
import { stateAt } from "../../src/building/brain/itinerary";
import { people, vehicles } from "../../src/building/brain/story";
import { getCarModel } from "../../src/building/carModels";
import nav from "../../src/building/config/navigation.json";
import surroundings from "../../src/building/config/surroundings.json";

const { lot, vehicles: set } = surroundings;
const cars = vehicles.filter((v) => !v.bus).map((v) => {
  const owner = people.find((p) => p.id === v.owner);
  const slot = nav.carSlots[owner.start];
  return { vehicle: v, model: getCarModel(slot.model), x: lot.bayX0 + slot.bay * lot.bayStep };
});

// The four corners of a car at a place and a heading (the nose points along (sin h, cos h)).
function corners(model, x, z, heading) {
  const f = [Math.sin(heading), Math.cos(heading)];
  const r = [Math.cos(heading), -Math.sin(heading)];
  return [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]) => [x + f[0] * a * model.length / 2 + r[0] * b * model.width / 2, z + f[1] * a * model.length / 2 + r[1] * b * model.width / 2]);
}

// Two convex shapes overlap unless some edge of either separates them.
function overlap(a, b) {
  for (const shape of [a, b]) {
    for (let i = 0; i < shape.length; i++) {
      const p = shape[i];
      const q = shape[(i + 1) % shape.length];
      const axis = [-(q[1] - p[1]), q[0] - p[0]];
      const project = (s) => s.map((c) => c[0] * axis[0] + c[1] * axis[1]);
      const [pa, pb] = [project(a), project(b)];
      if (Math.max(...pa) < Math.min(...pb) || Math.max(...pb) < Math.min(...pa)) return false;
    }
  }
  return true;
}

const angleDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

describe("a car backing out of its bay", () => {
  it("backs straight out, then turns in a curve until its nose points along the lane, and then drives straight", () => {
    for (const { vehicle } of cars) {
      const tl = vehicle.timeline;
      const stay = tl.legs.filter((l) => l.kind === "stay")[0];
      const leave = stay.start + stay.seconds;
      const gear = tl.legs.find((l) => l.kind === "stay" && l.start > leave);
      expect(gear, "a pause to change gear").toBeTruthy();
      const before = stateAt(tl, gear.start - 0.02).heading;
      const during = stateAt(tl, gear.start + gear.seconds / 2).heading;
      const after = stateAt(tl, gear.start + gear.seconds + 0.3).heading;
      // The car is parked with its nose toward -z, and ends with its nose along the lane, to -x.
      expect(Math.abs(angleDiff(stateAt(tl, leave + 0.1).heading, Math.PI)), "starts nose-first toward the back").toBeLessThan(0.05);
      expect(Math.abs(angleDiff(before, -Math.PI / 2)), "the curve ends with the nose along the lane").toBeLessThan(0.08);
      expect(Math.abs(angleDiff(during, before)), "stands still while changing gear").toBeLessThan(0.01);
      expect(Math.abs(angleDiff(after, before)), "then goes straight ahead").toBeLessThan(0.08);
      // The car never turns faster than a car can, and always turns the same way.
      let last = stateAt(tl, leave).heading;
      for (let t = leave + 0.3; t < gear.start; t += 0.3) {
        const h = stateAt(tl, t).heading;
        const step = angleDiff(h, last);
        expect(step, "turns one way only").toBeGreaterThanOrEqual(-1e-6);
        expect(step / 0.3, "turns at a rate a car can").toBeLessThan(1.4);
        last = h;
      }
    }
  });

  it("is clear of the cars parked beside it the whole way out", () => {
    for (const me of cars) {
      const tl = me.vehicle.timeline;
      const stay = tl.legs.filter((l) => l.kind === "stay")[0];
      const leave = stay.start + stay.seconds;
      for (let t = leave; t < leave + 14; t += 0.05) {
        const s = stateAt(tl, t);
        if (s.hidden) continue;
        const mine = corners(me.model, s.position[0], s.position[2], s.heading);
        for (const other of cars.filter((c) => c !== me)) {
          expect(overlap(mine, corners(other.model, other.x, set.bayZ, Math.PI)), `${me.vehicle.id} hits ${other.vehicle.id} at ${(t - leave).toFixed(2)} s`).toBe(false);
        }
      }
    }
  });

  it("ends up in the lane of the street, not on the sidewalk", () => {
    for (const { vehicle } of cars) {
      const tl = vehicle.timeline;
      const gear = tl.legs.find((l) => l.kind === "stay" && l.start > tl.legs.filter((x) => x.kind === "stay")[0].start);
      expect(stateAt(tl, gear.start + 0.1).position[2]).toBeCloseTo(set.lane, 1);
    }
  });
});

describe("the turn signal of a car pulling out", () => {
  it("blinks while it waits and merges, and is off again once it is driving along the lane", () => {
    for (const { vehicle } of cars) {
      const tl = vehicle.timeline;
      const gear = tl.legs.find((l) => l.kind === "stay" && l.gear);
      const forward = tl.legs[tl.legs.indexOf(gear) + 1];
      expect(gear.signal, "signals while it waits").toBe(-1);
      expect(forward.signal, "and as it pulls out").toBe(-1);
      expect(forward.signalSeconds, "but only for a few seconds").toBeGreaterThan(0);
      expect(forward.signalSeconds).toBeLessThan(forward.seconds / 2);
    }
  });
});
