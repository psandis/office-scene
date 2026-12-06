import { FLOOR_COUNT, FLOOR_HEIGHT } from "./buildingData";

export const ELEVATOR_BASE_Y = 0.14;

export function elevatorTargetY(floor) {
  const safeFloor = Math.max(0, Math.min(FLOOR_COUNT - 1, floor));
  return safeFloor * FLOOR_HEIGHT + ELEVATOR_BASE_Y;
}
