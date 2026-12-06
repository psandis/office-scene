import { describe, expect, it } from "vitest";
import {
  BUILDING_DEPTH,
  BUILDING_LENGTH,
  CORRIDOR_WIDTH,
  FLOOR_COUNT,
  FLOOR_HEIGHT,
  floors,
} from "../../src/building/buildingData";

describe("office building plan", () => {
  it("defines three complete floors", () => {
    expect(floors).toHaveLength(FLOOR_COUNT);
    for (const floor of floors) {
      expect(floor.north.length).toBeGreaterThanOrEqual(4);
      expect(floor.south.length).toBeGreaterThanOrEqual(4);
      expect(floor.serviceCore).toBeTruthy();
    }
  });

  it("uses plausible office dimensions", () => {
    expect(FLOOR_HEIGHT).toBeGreaterThanOrEqual(3);
    expect(CORRIDOR_WIDTH).toBeGreaterThanOrEqual(2.4);
    expect(BUILDING_LENGTH).toBeGreaterThan(BUILDING_DEPTH * 2);
  });
});
