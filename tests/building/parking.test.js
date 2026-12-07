import { describe, expect, it } from "vitest";
import { buildGraph } from "../../src/building/brain/graph";
import { people } from "../../src/building/brain/story";
import { doorLayout, getCarModel } from "../../src/building/carModels";
import cars from "../../src/building/config/cars.json";
import nav from "../../src/building/config/navigation.json";
import surroundings from "../../src/building/config/surroundings.json";

const { lot, vehicles } = surroundings;
const graph = buildGraph();
const drivers = people.filter((p) => p.vehicle).map((person) => {
  const slot = nav.carSlots[person.start];
  const model = getCarModel(slot.model);
  return { person, model, x: lot.bayX0 + slot.bay * lot.bayStep, z: vehicles.bayZ };
});

// The car stands with its nose toward -z, so its driver's door is on the +x side, and "forward" is -z.
describe("people and their parked cars", () => {
  it("stand beside the car, behind the rear edge of the door and outside the side", () => {
    for (const { person, model, x, z } of drivers) {
      const node = graph.nodes[person.start];
      expect(node[0] - x, `${person.id} outside the side of the car`).toBeGreaterThan(model.width / 2 + 0.3);
      expect(node[0] - x, `${person.id} not far from it`).toBeLessThan(model.width / 2 + 1.0);
      expect(node[1] - z, `${person.id} behind the door`).toBeGreaterThan(model.doorLength / 2 + 0.3);
      expect(node[1] - z, `${person.id} still beside the car`).toBeLessThan(model.length / 2);
    }
  });

  it("are never in the way of the door as it swings open, at any angle", () => {
    for (const { person, model, x, z } of drivers) {
      const node = graph.nodes[person.start];
      const { hinge } = doorLayout(model);
      for (let angle = 0; angle <= cars.doorAngle + 1e-9; angle += 0.04) {
        // The free edge of the door, in the world: out from the side and back along the car as it swings.
        const hx = x + model.width / 2;
        const hz = z - hinge;
        const tipX = hx + model.doorLength * Math.sin(angle);
        const tipZ = hz + model.doorLength * Math.cos(angle);
        for (let t = 0; t <= 1; t += 0.05) {
          const px = hx + (tipX - hx) * t;
          const pz = hz + (tipZ - hz) * t;
          expect(Math.hypot(node[0] - px, node[1] - pz), `${person.id} and the door of the car at ${angle.toFixed(2)} rad`).toBeGreaterThan(0.4);
        }
      }
    }
  });

  it("walk out along the gap without touching the neighbouring cars", () => {
    for (const { person } of drivers) {
      const from = graph.nodes[person.start];
      const to = graph.nodes[`${person.start}.out`];
      for (let t = 0; t <= 1; t += 0.05) {
        const px = from[0] + (to[0] - from[0]) * t;
        const pz = from[1] + (to[1] - from[1]) * t;
        for (const other of drivers) {
          const inside = Math.abs(px - other.x) < other.model.width / 2 + 0.3 && Math.abs(pz - other.z) < other.model.length / 2 + 0.3;
          expect(inside, `${person.id} walks into the car of ${other.person.id}`).toBe(false);
        }
      }
    }
  });

  it("park in bays whose neighbours leave room for the person and the door", () => {
    const sorted = [...drivers].sort((a, b) => a.x - b.x);
    for (let i = 1; i < sorted.length; i++) {
      expect(sorted[i].x - sorted[i - 1].x - sorted[i].model.width / 2 - sorted[i - 1].model.width / 2, "gap between two cars").toBeGreaterThan(0.7);
    }
    for (const { model, z } of drivers) {
      expect(z - model.length / 2, "the car fits in the lot").toBeGreaterThanOrEqual(lot.z[0]);
      expect(z + model.length / 2, "the car stays out of the street").toBeLessThanOrEqual(lot.z[1]);
    }
  });
});
