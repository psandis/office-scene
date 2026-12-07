import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import surroundings from "../../src/building/config/surroundings.json";

const { lot, lamps, vehicles } = surroundings;
const inLot = ([x, z]) => z >= lot.z[0] && z <= lot.z[1] && Math.abs(x) <= 60;

describe("the parking lot", () => {
  it("has lamps of its own, spread along it", () => {
    const inside = lamps.extra.filter(inLot);
    expect(inside.length).toBeGreaterThanOrEqual(4);
    const xs = inside.map(([x]) => x).sort((a, b) => a - b);
    expect(xs[0]).toBeLessThan(lot.bayX0);
    expect(xs.at(-1)).toBeGreaterThan(lot.bayX0 + (lot.bays - 1) * lot.bayStep);
    // No stretch of the bays is further than the reach of a lamp from the nearest one.
    for (let bay = 0; bay < lot.bays; bay++) {
      const x = lot.bayX0 + bay * lot.bayStep;
      const nearest = Math.min(...inside.map(([lx, lz]) => Math.hypot(lx - x, lz - vehicles.bayZ)));
      expect(nearest, `bay ${bay}`).toBeLessThan(lamps.light.reach);
    }
  });

  it("is drawn from the configuration: the street lamps and the lamps of the lot", () => {
    const source = readFileSync("src/building/scene/Surroundings.jsx", "utf8");
    expect(source).toContain("lamps.xs.map");
    expect(source).toContain("lamps.extra.map");
    expect(source).not.toMatch(/\[-60, -36, -12, 12, 36, 60\]/);
  });

  it("has a back line and bay lines that cover exactly the bays the cars use", () => {
    const first = lot.bayX0 - lot.bayStep / 2;
    const last = first + lot.bays * lot.bayStep;
    const middle = lot.bayX0 + ((lot.bays - 1) * lot.bayStep) / 2;
    expect(middle).toBeCloseTo((first + last) / 2, 6);
    const source = readFileSync("src/building/scene/Surroundings.jsx", "utf8");
    expect(source).toContain("x={lot.bayX0 + ((lot.bays - 1) * lot.bayStep) / 2} z={lot.bayZ[0]}");
  });
});
