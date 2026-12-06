import building from "../config/building.json";
import { Box, GlassBox } from "./Primitives";

export function StairTower({ side }) {
  const { dimensions, stairs, palette } = building;
  const x = side * stairs.x;
  const run = stairs.runLength / stairs.stepCount;
  const rise = dimensions.floorHeight / stairs.stepCount;

  return (
    <group>
      {Array.from({ length: dimensions.floorCount - 1 }, (_, level) => (
        <group key={level}>
          {Array.from({ length: stairs.stepCount }, (_, step) => (
            <Box key={step} size={[stairs.width, rise, run + 0.025]} position={[x, level * dimensions.floorHeight + 0.12 + rise * (step + 0.5), -2.25 + run * (step + 0.5)]} color={palette.stair} />
          ))}
          <Box size={[2.65, 0.16, 1.4]} position={[x, (level + 1) * dimensions.floorHeight, 2.55]} color={palette.stair} />
          <Box size={[0.07, 1, 5.3]} position={[x - 1.24, level * dimensions.floorHeight + 1.85, 0]} color={palette.rail} metalness={0.7} />
          <Box size={[0.07, 1, 5.3]} position={[x + 1.24, level * dimensions.floorHeight + 1.85, 0]} color={palette.rail} metalness={0.7} />
        </group>
      ))}
      <GlassBox size={[2.95, dimensions.floorHeight * dimensions.floorCount, 0.13]} position={[x, dimensions.floorHeight * dimensions.floorCount / 2, 3.3]} opacity={0.22} />
      <GlassBox size={[2.95, dimensions.floorHeight * dimensions.floorCount, 0.13]} position={[x, dimensions.floorHeight * dimensions.floorCount / 2, -3.3]} opacity={0.18} />
    </group>
  );
}

export function StairSlice() {
  const { stairs, palette } = building;
  return (
    <group>
      {[-1, 1].map((side) => (
        <group key={side}>
          {Array.from({ length: 10 }, (_, step) => (
            <Box key={step} size={[stairs.width, 0.14, 0.3]} position={[side * stairs.x, 0.2 + step * 0.14, -2 + step * 0.3]} color={palette.stair} />
          ))}
          <GlassBox size={[2.8, 2.9, 0.08]} position={[side * stairs.x, 1.55, 3.25]} opacity={0.2} />
        </group>
      ))}
    </group>
  );
}
