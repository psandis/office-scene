import { describe, expect, it } from "vitest";
import building from "../../src/building/config/building.json";
import { LANDING, RISER, STEPS_PER_FLIGHT, climb, flight, floorLevel, landing, levelsWithStairs, walkingSurface } from "../../src/building/stairsGeometry";

const { dimensions, stairs } = building;
const floors = Array.from({ length: dimensions.floorCount }, (_, i) => i);
const sides = [-1, 1];

describe("the escape stairs", () => {
  it("have comfortable steps", () => {
    expect(RISER).toBeLessThanOrEqual(0.19);
    expect(RISER).toBeGreaterThanOrEqual(0.15);
    expect(stairs.tread).toBeGreaterThanOrEqual(0.25);
    // Blondel's rule for an easy stair: two risers and a tread make about 63 cm.
    expect(2 * RISER + stairs.tread).toBeGreaterThan(0.58);
    expect(2 * RISER + stairs.tread).toBeLessThan(0.66);
    expect(stairs.halfWidth - stairs.gap).toBeGreaterThanOrEqual(1.1);
  });

  it("climb exactly one floor per two flights", () => {
    expect(STEPS_PER_FLIGHT * RISER * 2).toBeCloseTo(dimensions.floorHeight, 9);
    for (const level of levelsWithStairs()) {
      expect(flight(level, "upper").at(-1).top).toBeCloseTo(floorLevel(level + 1), 9);
    }
  });

  it("let one walk from each floor to the next, and back, with no step higher than a riser", () => {
    for (const side of sides) {
      for (const level of levelsWithStairs()) {
        const up = climb(level, side);
        for (let i = 1; i < up.length; i++) expect(Math.abs(up[i] - up[i - 1])).toBeLessThanOrEqual(RISER + 1e-9);
        expect(up[0]).toBeCloseTo(floorLevel(level), 9);
        expect(up.at(-1)).toBeCloseTo(floorLevel(level + 1), 9);
      }
    }
  });

  it("connect every floor to every other floor, in both ends, up and down", () => {
    for (const side of sides) {
      for (const from of floors) {
        for (const to of floors) {
          if (from === to) continue;
          const path = walkingSurface(from, to, side);
          expect(path[0]).toBeCloseTo(floorLevel(from), 9);
          expect(path.at(-1)).toBeCloseTo(floorLevel(to), 9);
          for (let i = 1; i < path.length; i++) expect(Math.abs(path[i] - path[i - 1])).toBeLessThanOrEqual(RISER + 1e-9);
        }
      }
    }
  });

  it("have a landing as deep as the stair is wide, and clear head room above every tread", () => {
    expect(LANDING.x1 - LANDING.x0).toBeGreaterThanOrEqual(0.9 - 1e-9);
    // The next flight above lies a floor higher, so what is left over is a floor less its slab and tread.
    expect(dimensions.floorHeight - 0.22 - 0.14).toBeGreaterThanOrEqual(stairs.headroom);
  });

  it("keep the two lanes apart and inside the stairwell", () => {
    for (const level of levelsWithStairs()) {
      const lower = flight(level, "lower");
      const upper = flight(level, "upper");
      for (const step of lower) expect(step.z1).toBeLessThanOrEqual(-stairs.gap + 1e-9);
      for (const step of upper) expect(step.z0).toBeGreaterThanOrEqual(stairs.gap - 1e-9);
      for (const step of [...lower, ...upper]) {
        expect(Math.abs(step.x0)).toBeGreaterThanOrEqual(stairs.innerX - 1e-9);
        expect(Math.abs(step.x1)).toBeLessThanOrEqual(stairs.outerX + 1e-9);
      }
    }
    expect(stairs.outerX).toBeLessThan(dimensions.length / 2);
  });

  it("are the same in both ends, mirrored", () => {
    for (const level of levelsWithStairs()) {
      const east = flight(level, "lower", 1);
      const west = flight(level, "lower", -1);
      east.forEach((step, i) => {
        expect(west[i].x0).toBeCloseTo(-step.x1, 9);
        expect(west[i].x1).toBeCloseTo(-step.x0, 9);
        expect(west[i].top).toBeCloseTo(step.top, 9);
      });
      const l = landing(level, 1);
      const m = landing(level, -1);
      expect(m.x0).toBeCloseTo(-l.x1, 9);
    }
  });

  it("start where the corridor ends, so they can be entered", () => {
    expect(flight(0, "lower")[0].x0).toBeCloseTo(stairs.innerX, 9);
    expect(flight(0, "upper").at(-1).x0).toBeCloseTo(stairs.innerX, 9);
    expect(stairs.innerX * 2).toBeLessThan(dimensions.length);
  });
});
