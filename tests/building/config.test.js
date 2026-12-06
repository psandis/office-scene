import { describe, expect, it } from "vitest";
import building from "../../src/building/config/building.json";
import floors from "../../src/building/config/floors.json";
import people from "../../src/building/config/people.json";

describe("config-driven building", () => {
  it("keeps every floor compatible with the configured room grid", () => {
    expect(floors).toHaveLength(building.dimensions.floorCount);
    for (const floor of floors) {
      expect(floor.north).toHaveLength(building.roomGrid.centers.length);
      expect(floor.south).toHaveLength(building.roomGrid.centers.length);
      for (const room of [...floor.north, ...floor.south]) {
        expect(["solid", "glass", "tinted"]).toContain(room.wall);
        expect(room.name).toBeTruthy();
        expect(room.type).toBeTruthy();
      }
    }
  });

  it("keeps the lift and both stairs inside the building footprint", () => {
    expect(Math.abs(building.elevator.x) + building.elevator.width / 2).toBeLessThan(building.dimensions.length / 2);
    expect(Math.abs(building.elevator.z) + building.elevator.depth / 2).toBeLessThan(building.dimensions.depth / 2);
    expect(building.stairs.x + building.stairs.width / 2).toBeLessThan(building.dimensions.length / 2);
  });

  it("defines valid people routes", () => {
    expect(people.people.length).toBeGreaterThan(0);
    for (const person of people.people) {
      expect(person.from).toHaveLength(3);
      if (person.to) {
        expect(person.to).toHaveLength(3);
        expect(person.duration).toBeGreaterThan(0);
      }
    }
  });
});
