import building from "./config/building.json";
import { FLOOR_COUNT, FLOOR_HEIGHT } from "./buildingData";

export const ELEVATOR_BASE_Y = building.elevator.baseY;

export function elevatorTargetY(floor) {
  const safeFloor = Math.max(0, Math.min(FLOOR_COUNT - 1, floor));
  return safeFloor * FLOOR_HEIGHT + ELEVATOR_BASE_Y;
}
