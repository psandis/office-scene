import { describe, expect, it } from "vitest";
import building from "../../src/building/config/building.json";
import people from "../../src/building/config/people.json";
import { lobbyObstacles, seatingPlan, RECEPTION } from "../../src/building/lobby";

const RADIUS = 0.3;
const WIDTH = building.dimensions.depth / 2;

// Points along a route, every few centimetres.
function along(path, step = 0.05) {
  const points = [];
  for (let i = 1; i < path.length; i++) {
    const [ax, , az] = path[i - 1];
    const [bx, , bz] = path[i];
    const length = Math.hypot(bx - ax, bz - az);
    for (let d = 0; d <= length; d += step) points.push({ x: ax + ((bx - ax) * d) / length, z: az + ((bz - az) * d) / length });
  }
  return points;
}

const hits = (point, box) => point.x > box.minX - RADIUS && point.x < box.maxX + RADIUS && point.z > box.minZ - RADIUS && point.z < box.maxZ + RADIUS;

describe("the ground-floor lobby", () => {
  const obstacles = lobbyObstacles();

  it("has furniture to walk around", () => {
    expect(obstacles.length).toBeGreaterThan(8);
  });

  it("keeps everything inside the building", () => {
    for (const box of obstacles) {
      expect(Math.abs(box.minX)).toBeLessThan(building.dimensions.length / 2);
      expect(Math.abs(box.maxX)).toBeLessThan(building.dimensions.length / 2);
      expect(Math.abs(box.minZ)).toBeLessThan(WIDTH);
      expect(Math.abs(box.maxZ)).toBeLessThan(WIDTH);
    }
  });

  it("puts the reception in the middle and its counter clear of the sofas", () => {
    const counter = obstacles.find((box) => box.minX < 0 && box.maxX > 0 && Math.abs((box.minZ + box.maxZ) / 2 - RECEPTION.z) < 0.01);
    expect(counter).toBeTruthy();
    for (const box of obstacles) {
      if (box === counter) continue;
      const overlap = box.minX < counter.maxX && box.maxX > counter.minX && box.minZ < counter.maxZ && box.maxZ > counter.minZ;
      // Only the clerk stands at the counter.
      if (box.maxX - box.minX > 0.7) expect(overlap).toBe(false);
    }
  });

  it("lets nobody walk through the furniture on the way in", () => {
    for (const person of people.people) {
      if (!person.path) continue;
      for (const point of along(person.path)) {
        // Inside only: the facade stands at the south edge.
        if (point.z < -WIDTH) continue;
        for (const box of obstacles) expect(hits(point, box)).toBe(false);
      }
    }
  });

  it("puts the seating of a wide hall at its outer end and keeps the middle free", () => {
    for (const bias of [-1, 1]) {
      const plan = seatingPlan(-4.05, 9, bias);
      for (const sofa of plan.sofas) expect(Math.sign(sofa.x)).toBe(bias);
      for (const plant of plan.plants) expect(Math.sign(plant.x)).toBe(bias);
    }
  });

  it("puts one sofa in the middle of a narrow room", () => {
    expect(seatingPlan(4.05, 3.55).sofas).toEqual([{ x: 0, z: expect.any(Number) }]);
  });
});
