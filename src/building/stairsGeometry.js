// The two escape stairs, one at each end, as plain numbers: every tread, every landing, so that the
// drawing and the tests use the same geometry. Each stair is a switchback. From a floor, a lower flight
// climbs outward along one side of the stairwell to a landing, and an upper flight returns along the other
// side to the next floor, so one can walk up and down between all floors from either end.
import building from "./config/building.json";

const { dimensions, stairs } = building;

// The walking surface of a floor lies this far above the floor's origin: the top of its corridor floor.
export const WALK_Y = 0.1625;
export const TREAD_THICKNESS = 0.14;

export const STEPS_PER_FLIGHT = Math.round(dimensions.floorHeight / 2 / stairs.riser);
export const RISER = dimensions.floorHeight / 2 / STEPS_PER_FLIGHT;
export const LANDING = {
  x0: stairs.innerX + STEPS_PER_FLIGHT * stairs.tread,
  x1: stairs.outerX,
};

export const floorLevel = (level) => level * dimensions.floorHeight + WALK_Y;

// The treads of the lower or upper flight that starts on a floor, in the east end; the west end is its mirror.
export function flight(level, kind, side = 1) {
  const base = floorLevel(level);
  const lower = kind === "lower";
  const z0 = lower ? -stairs.halfWidth : stairs.gap;
  const z1 = lower ? -stairs.gap : stairs.halfWidth;

  return Array.from({ length: STEPS_PER_FLIGHT }, (_, i) => {
    // The lower flight climbs outward from the corridor; the upper one returns from the landing toward it.
    const x0 = lower ? stairs.innerX + i * stairs.tread : LANDING.x0 - (i + 1) * stairs.tread;
    const top = base + (lower ? 0 : STEPS_PER_FLIGHT * RISER) + (i + 1) * RISER;
    const a = side * x0;
    const b = side * (x0 + stairs.tread);
    return { x0: Math.min(a, b), x1: Math.max(a, b), z0, z1, top };
  });
}

export function landing(level, side = 1) {
  const a = side * LANDING.x0;
  const b = side * LANDING.x1;
  return { x0: Math.min(a, b), x1: Math.max(a, b), z0: -stairs.halfWidth, z1: stairs.halfWidth, top: floorLevel(level) + STEPS_PER_FLIGHT * RISER };
}

export const levelsWithStairs = () => Array.from({ length: dimensions.floorCount - 1 }, (_, level) => level);

// The surface heights met by someone walking up from one floor to the next, in the order of walking:
// the floor, each tread of the lower flight, the landing, each tread of the upper flight, the next floor.
export function climb(level, side = 1) {
  const lower = flight(level, "lower", side).map((step) => step.top);
  const upper = flight(level, "upper", side).map((step) => step.top);
  return [floorLevel(level), ...lower, landing(level, side).top, ...upper, floorLevel(level + 1)];
}

// The same from any floor to any other: up, or down by walking the same surfaces backwards.
export function walkingSurface(from, to, side = 1) {
  const up = to > from;
  const [low, high] = up ? [from, to] : [to, from];
  const heights = [];
  for (let level = low; level < high; level++) heights.push(...climb(level, side));
  return up ? heights : heights.reverse();
}
