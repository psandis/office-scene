import building from "../config/building.json";
import { LANDING, RISER, STEPS_PER_FLIGHT, TREAD_THICKNESS, WALK_Y, flight, landing, levelsWithStairs } from "../stairsGeometry";
import { Box, GlassBox } from "./Primitives";

const { dimensions, stairs, palette } = building;

function Flight({ steps, offset, lower, side }) {
  const first = steps[0];
  const last = steps.at(-1);
  const length = Math.hypot((STEPS_PER_FLIGHT * stairs.tread), STEPS_PER_FLIGHT * RISER);
  const angle = Math.atan2(RISER, stairs.tread);
  const centerX = (first.x0 + first.x1 + last.x0 + last.x1) / 4;
  const centerY = (first.top + last.top) / 2 - TREAD_THICKNESS - 0.07;
  const z = (first.z0 + first.z1) / 2;
  const width = first.z1 - first.z0;
  // Outward in the east end is +x; the west end mirrors it, and an upper flight returns the other way.
  const climbsOutward = (side > 0) === lower;
  return (
    <group position={[0, offset, 0]}>
      {steps.map((step, i) => (
        <Box key={i} size={[step.x1 - step.x0, TREAD_THICKNESS, width]} position={[(step.x0 + step.x1) / 2, step.top - TREAD_THICKNESS / 2, z]} color={palette.stair} />
      ))}
      <mesh position={[centerX, centerY, z]} rotation={[0, 0, climbsOutward ? angle : -angle]} castShadow receiveShadow>
        <boxGeometry args={[length, 0.14, width]} />
        <meshStandardMaterial color="#9aa4a9" roughness={0.8} />
      </mesh>
    </group>
  );
}

function Landing({ level, side, offset }) {
  const l = landing(level, side);
  return <Box size={[l.x1 - l.x0, 0.16, l.z1 - l.z0]} position={[(l.x0 + l.x1) / 2, l.top - 0.08 + offset, 0]} color={palette.stair} />;
}

// Both flights of one level, in both ends. offset moves them down when only one floor is shown.
function Levels({ levels, offset = 0 }) {
  return (
    <group>
      {[-1, 1].flatMap((side) => levels.map((level) => (
        <group key={`${side}-${level}`}>
          <Flight steps={flight(level, "lower", side)} offset={offset} lower side={side} />
          <Landing level={level} side={side} offset={offset} />
          <Flight steps={flight(level, "upper", side)} offset={offset} lower={false} side={side} />
        </group>
      )))}
    </group>
  );
}

export function StairTower() {
  return <Levels levels={levelsWithStairs()} />;
}

// The stairs shown with one floor: the flights that start on it and those that arrive from below.
export function StairSlice({ floor }) {
  const levels = [floor - 1, floor].filter((level) => level >= 0 && level < dimensions.floorCount - 1);
  return <Levels levels={levels} offset={-floor * dimensions.floorHeight} />;
}

// The walls around the stairwell on one floor, the glass end wall, and a guard where the top floor has no flight up.
export function StairHall({ index }) {
  const wallY = dimensions.wallHeight / 2 + 0.16;
  const topFloor = index === dimensions.floorCount - 1;
  return (
    <group>
      {[-1, 1].map((side) => (
        <group key={side}>
          {[-1, 1].map((z) => (
            <Box key={z} size={[stairs.outerX - 13, dimensions.wallHeight, 0.1]} position={[side * (13 + stairs.outerX) / 2, wallY, z * (stairs.halfWidth + 0.05)]} color={palette.wall} />
          ))}
          <GlassBox size={[0.08, 2.72, stairs.halfWidth * 2 + 0.2]} position={[side * (stairs.outerX + 0.05), 1.52, 0]} opacity={0.3} />
          <Box size={[0.14, dimensions.wallHeight, 0.14]} position={[side * (stairs.outerX + 0.05), wallY, 0]} color={palette.frame} metalness={0.6} />
          {topFloor && <Box size={[0.05, 1, stairs.halfWidth - stairs.gap]} position={[side * (stairs.innerX + 0.03), WALK_Y + 0.5, -(stairs.halfWidth + stairs.gap) / 2]} color={palette.rail} metalness={0.7} />}
        </group>
      ))}
    </group>
  );
}

export { LANDING };
