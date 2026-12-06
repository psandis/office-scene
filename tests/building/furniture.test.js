import { describe, expect, it } from "vitest";
import building from "../../src/building/config/building.json";
import { SOFA, seatingPlan, wallSofaZ } from "../../src/building/lobby";
import { MEETING_CHAIR, meetingLayout, seatOnChair } from "../../src/building/meeting";

const wallZ = building.dimensions.depth / 2;

describe("meeting room chairs", () => {
  for (const z of [4.05, -4.05]) {
    const { tables, chairs } = meetingLayout(z);

    it(`every chair faces the nearest table (z ${z})`, () => {
      for (const chair of chairs) {
        const nearest = tables.reduce((a, b) => (Math.hypot(a.x - chair.x, a.z - chair.z) < Math.hypot(b.x - chair.x, b.z - chair.z) ? a : b));
        const forward = { x: -Math.sin(chair.rotation), z: -Math.cos(chair.rotation) };
        const toward = { x: nearest.x - chair.x, z: nearest.z - chair.z };
        const length = Math.hypot(toward.x, toward.z);
        expect((forward.x * toward.x + forward.z * toward.z) / length).toBeGreaterThan(0.7);
      }
    });

    it(`every chair has room to sit and stand up (z ${z})`, () => {
      const isEnd = (c) => Math.abs(Math.abs(c.rotation) - Math.PI / 2) < 0.01;
      const rowEast = Math.max(...chairs.filter((c) => !isEnd(c)).map((c) => c.x));
      for (const chair of chairs.filter((c) => (isEnd(c) ? c.x > 0 : c.x === rowEast))) {
        const { from, at } = seatOnChair(chair);
        for (const table of tables) expect(Math.hypot(at.x - table.x, at.z - table.z)).toBeGreaterThan(table.radius);
        for (const other of chairs.filter((c) => c !== chair)) {
          const apart = Math.max(Math.abs(other.x - from.x), Math.abs(other.z - from.z));
          expect(apart).toBeGreaterThan(MEETING_CHAIR.size / 2 + 0.2);
        }
        expect(Math.abs(from.z)).toBeGreaterThan(building.dimensions.corridorWidth / 2);
        expect(Math.abs(from.z)).toBeLessThan(wallZ - 0.2);
      }
    });
  }
});

describe("sofas", () => {
  it("stand with their back to the facade wall, facing a table that is free in front", () => {
    for (const side of [1, -1]) {
      for (const width of [4, 8]) {
        const plan = seatingPlan(side * 4.05, width, 1);
        const sofa = plan.sofas[0];
        const backEdge = Math.abs(sofa.z) + (SOFA.depth * SOFA.scale) / 2;
        expect(wallZ - backEdge).toBeLessThan(0.2);
        expect(wallZ - backEdge).toBeGreaterThan(0);
        expect(Math.sign(plan.table.z - sofa.z)).toBe(-side);
        const gap = Math.abs(sofa.z - plan.table.z) - (SOFA.depth * SOFA.scale) / 2 - 0.62;
        expect(gap).toBeGreaterThan(0.3);
      }
    }
    expect(Math.abs(wallSofaZ(1))).toBeGreaterThan(5.5);
  });
});
