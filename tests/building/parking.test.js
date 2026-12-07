import { describe, expect, it } from "vitest";
import { buildGraph } from "../../src/building/brain/graph";
import { carWays } from "../../src/building/brain/plan";
import { people } from "../../src/building/brain/story";
import surroundings from "../../src/building/config/surroundings.json";

const { cars, lot, vehicles } = surroundings;
const graph = buildGraph();
const drivers = people.filter((p) => p.vehicle);
// The footprint of a parked car, from the size of the kit's car and its scale.
const HALF_WIDTH = 0.75 * cars.scale;
const HALF_LENGTH = 1.3 * cars.scale;
const rect = (person) => {
  const x = lot.bayX0 + (graph.nodes[person.start] ? Math.round((graph.nodes[person.start][0] - lot.bayX0 - vehicles.doorSide * (HALF_WIDTH + vehicles.doorGap)) / lot.bayStep) : 0) * lot.bayStep;
  return { x, z: vehicles.bayZ };
};

describe("people and their parked cars", () => {
  it("stand at the side of the car, level with its door, not behind it", () => {
    for (const person of drivers) {
      const node = graph.nodes[person.start];
      const car = rect(person);
      expect(Math.abs(node[1] - car.z), `${person.id} beside the car`).toBeLessThan(HALF_LENGTH * 0.5);
      expect(node[0] - car.x, `${person.id} outside the side of the car`).toBeGreaterThan(HALF_WIDTH + 0.3);
      expect(node[0] - car.x, `${person.id} not far from it`).toBeLessThan(HALF_WIDTH + 1.0);
    }
  });

  it("walk out along the gap without touching the neighbouring cars", () => {
    for (const person of drivers) {
      const from = graph.nodes[person.start];
      const to = graph.nodes[`${person.start}.out`];
      for (let t = 0; t <= 1; t += 0.05) {
        const x = from[0] + (to[0] - from[0]) * t;
        const z = from[1] + (to[1] - from[1]) * t;
        for (const other of drivers) {
          const car = rect(other);
          const inside = Math.abs(x - car.x) < HALF_WIDTH + 0.3 && Math.abs(z - car.z) < HALF_LENGTH + 0.3;
          expect(inside, `${person.id} walks into the car of ${other.id}`).toBe(false);
        }
      }
    }
  });

  it("park in a bay whose neighbours leave room for a door", () => {
    const bays = drivers.map((p) => carWays(p).park[0]).sort((a, b) => a - b);
    for (let i = 1; i < bays.length; i++) expect(bays[i] - bays[i - 1] - 2 * HALF_WIDTH, "gap between two cars").toBeGreaterThan(0.7);
  });
});
