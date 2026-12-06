import { describe, expect, it } from "vitest";
import { FLOOR_COUNT, FLOOR_HEIGHT } from "../../src/building/buildingData";
import { ELEVATOR_BASE_Y, elevatorTargetY } from "../../src/building/elevatorMotion";

describe("elevator travel", () => {
  it("stops level with every office floor", () => {
    const stops = Array.from({ length: FLOOR_COUNT }, (_, floor) => elevatorTargetY(floor));
    expect(stops[0]).toBe(ELEVATOR_BASE_Y);
    expect(stops).toEqual(stops.toSorted((a, b) => a - b));
    for (let floor = 1; floor < FLOOR_COUNT; floor += 1) {
      expect(stops[floor] - stops[floor - 1]).toBeCloseTo(FLOOR_HEIGHT);
    }
  });

  it("keeps invalid requests inside the shaft", () => {
    expect(elevatorTargetY(-3)).toBe(elevatorTargetY(0));
    expect(elevatorTargetY(99)).toBe(elevatorTargetY(FLOOR_COUNT - 1));
  });
});
