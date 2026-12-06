import building from "./config/building.json";
import floorPlans from "./config/floors.json";

export const FLOOR_HEIGHT = building.dimensions.floorHeight;
export const FLOOR_COUNT = building.dimensions.floorCount;
export const BUILDING_LENGTH = building.dimensions.length;
export const BUILDING_DEPTH = building.dimensions.depth;
export const CORRIDOR_WIDTH = building.dimensions.corridorWidth;
export const floors = floorPlans;
