import { describe, expect, it } from "vitest";
import building from "../../src/building/config/building.json";
import floors from "../../src/building/config/floors.json";
import people from "../../src/building/config/people.json";

describe("config-driven building", () => {
  it("keeps every floor compatible with the configured room grid", () => {
    expect(floors).toHaveLength(building.dimensions.floorCount);
    for (const floor of floors) {
      const extents = floor.extents ?? building.roomGrid.extents;
      expect(floor.north).toHaveLength(extents.north.length);
      expect(floor.south).toHaveLength(extents.south.length);
      for (const room of [...floor.north, ...floor.south]) {
        expect(["solid", "glass", "tinted", "open"]).toContain(room.wall);
        expect(room.name).toBeTruthy();
        expect(room.type).toBeTruthy();
      }
    }
  });

  it("keeps the lift and both stairs inside the building footprint", () => {
    expect(Math.abs(building.elevator.x) + building.elevator.width / 2).toBeLessThan(building.dimensions.length / 2);
    expect(Math.abs(building.elevator.z) + building.elevator.depth / 2).toBeLessThan(building.dimensions.depth / 2);
    expect(building.stairs.outerX).toBeLessThan(building.dimensions.length / 2);
  });

  it("defines valid people routes", () => {
    expect(Array.isArray(people.people)).toBe(true);
    for (const person of people.people) {
      if (person.path) {
        expect(person.path.length).toBeGreaterThanOrEqual(2);
        for (const point of person.path) expect(point).toHaveLength(3);
        expect(person.speed).toBeGreaterThan(0);
      } else {
        expect(person.from).toHaveLength(3);
      }
    }
  });
});
