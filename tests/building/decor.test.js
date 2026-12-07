import { describe, expect, it } from "vitest";
import building from "../../src/building/config/building.json";
import floors from "../../src/building/config/floors.json";
import { floorItems } from "../../src/building/decorPlan";

const MARGIN = 0.3;

describe("decoration", () => {
  it("stays inside the room it belongs to, on every floor", () => {
    let checked = 0;
    for (const plan of floors) {
      const extents = plan.extents ?? building.roomGrid.extents;
      for (const [side, name] of [[1, "north"], [-1, "south"]]) {
        plan[name].forEach((room, i) => {
          const [from, to] = extents[name][i];
          const width = to - from;
          for (const item of floorItems(room.type, width, side * 4.05)) {
            expect(Math.abs(item.x), `${room.name} on floor ${plan.number}`).toBeLessThanOrEqual(width / 2 - MARGIN);
            expect(Math.abs(item.z), `${room.name} depth`).toBeLessThan(building.dimensions.depth / 2 - 0.1);
            checked += 1;
          }
        });
      }
    }
    expect(checked).toBeGreaterThan(0);
  });

  it("puts no standing lamp, tree or flowers in a restroom or a lobby", () => {
    expect(floorItems("service", 4, 4.05)).toEqual([]);
    expect(floorItems("lobby", 8, -4.05)).toEqual([]);
  });
});
