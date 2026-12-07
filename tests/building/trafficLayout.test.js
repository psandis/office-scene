import { describe, expect, it } from "vitest";
import { seeded } from "../../src/building/brain/random";
import surroundings from "../../src/building/config/surroundings.json";
import { gapsAhead, startPositions } from "../../src/building/trafficLayout";

const LIMIT = surroundings.extent.x - 4;

describe("the cars of the street at the start", () => {
  it("are spread along the lanes, none in a bunch, whatever the random numbers are", () => {
    for (const seed of [1, 2, 3, 5, 8, 13, 21]) {
      const xs = startPositions(surroundings.traffic.cars, LIMIT, seeded(seed));
      for (const east of [true, false]) {
        const gaps = gapsAhead(xs, east, LIMIT);
        const even = (2 * LIMIT) / Math.ceil(surroundings.traffic.cars / 2);
        for (const gap of gaps) {
          expect(gap, `seed ${seed}`).toBeGreaterThan(even * 0.5);
          expect(gap, `seed ${seed}`).toBeLessThan(even * 1.5);
        }
      }
    }
  });

  it("stay inside the map", () => {
    const xs = startPositions(surroundings.traffic.cars, LIMIT, seeded(7));
    for (const x of xs) expect(Math.abs(x)).toBeLessThanOrEqual(LIMIT);
  });
});
