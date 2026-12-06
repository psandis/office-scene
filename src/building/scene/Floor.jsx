import building from "../config/building.json";
import floorPlans from "../config/floors.json";
import { RoomInterior } from "./Furniture";
import { Box, GlassBox } from "./Primitives";
import { StairHall } from "./Stairs";

function Door({ x, side, wall }) {
  const { dimensions, palette } = building;
  const z = side * (dimensions.corridorWidth / 2 + 0.035);
  const glass = wall !== "solid";
  const tint = wall === "tinted" ? palette.darkGlass : palette.clearGlass;
  return (
    <group position={[x, 0, z]}>
      {glass ? (
        <>
          <GlassBox size={[0.86, 2.03, 0.06]} position={[0, 1.17, 0]} color={tint} opacity={wall === "tinted" ? 0.46 : 0.27} />
          <Box size={[0.96, 0.055, 0.09]} position={[0, 0.14, 0]} color={palette.frame} metalness={0.62} />
          <Box size={[0.96, 0.055, 0.09]} position={[0, 2.2, 0]} color={palette.frame} metalness={0.62} />
          <Box size={[0.055, 2.12, 0.09]} position={[-0.45, 1.17, 0]} color={palette.frame} metalness={0.62} />
          <Box size={[0.055, 2.12, 0.09]} position={[0.45, 1.17, 0]} color={palette.frame} metalness={0.62} />
        </>
      ) : (
        <Box size={[0.95, 2.15, 0.08]} position={[0, 1.16, 0]} color={palette.wood} roughness={0.55} />
      )}
      <Box size={[0.05, 0.05, 0.055]} position={[side * -0.3, 1.18, -side * 0.07]} color="#c7b36a" metalness={0.7} />
    </group>
  );
}

function CorridorWall({ room, x, side }) {
  const { dimensions, roomGrid, palette } = building;
  const doorWidth = 1.05;
  const sideWidth = (roomGrid.width - doorWidth) / 2;
  const z = side * dimensions.corridorWidth / 2;

  if (room.wall !== "solid") {
    const tint = room.wall === "tinted" ? palette.darkGlass : palette.clearGlass;
    const opacity = room.wall === "tinted" ? 0.46 : 0.26;
    return (
      <group>
        <GlassBox size={[sideWidth - 0.08, 2.72, 0.075]} position={[x - (doorWidth + sideWidth) / 2, 1.52, z]} color={tint} opacity={opacity} />
        <GlassBox size={[sideWidth - 0.08, 2.72, 0.075]} position={[x + (doorWidth + sideWidth) / 2, 1.52, z]} color={tint} opacity={opacity} />
        <Box size={[roomGrid.width, 0.08, 0.11]} position={[x, 0.17, z]} color={palette.frame} metalness={0.62} />
        <Box size={[roomGrid.width, 0.08, 0.11]} position={[x, 2.88, z]} color={palette.frame} metalness={0.62} />
        {[x - roomGrid.width / 2, x - doorWidth / 2, x + doorWidth / 2, x + roomGrid.width / 2].map((frameX) => (
          <Box key={frameX} size={[0.065, 2.78, 0.11]} position={[frameX, 1.53, z]} color={palette.frame} metalness={0.62} />
        ))}
        <Door x={x} side={side} wall={room.wall} />
      </group>
    );
  }

  return (
    <group>
      <Box size={[sideWidth, dimensions.wallHeight, 0.12]} position={[x - (doorWidth + sideWidth) / 2, dimensions.wallHeight / 2 + 0.16, z]} color={palette.wall} />
      <Box size={[sideWidth, dimensions.wallHeight, 0.12]} position={[x + (doorWidth + sideWidth) / 2, dimensions.wallHeight / 2 + 0.16, z]} color={palette.wall} />
      <Box size={[doorWidth, 0.92, 0.12]} position={[x, 2.78, z]} color={palette.wall} />
      <Door x={x} side={side} wall="solid" />
    </group>
  );
}

function Core() {
  const { dimensions, elevator, palette } = building;
  return (
    <group>
      <Box size={[4.8, dimensions.wallHeight, 0.12]} position={[0, dimensions.wallHeight / 2 + 0.16, -dimensions.corridorWidth / 2]} color={palette.wall} />
      <Box size={[0.12, dimensions.wallHeight, 4.35]} position={[-2.4, dimensions.wallHeight / 2 + 0.16, -3.45]} color={palette.wall} />
      <Box size={[0.12, dimensions.wallHeight, 4.35]} position={[2.4, dimensions.wallHeight / 2 + 0.16, -3.45]} color={palette.wall} />
      <Box size={[2.3, dimensions.wallHeight, 0.12]} position={[-3.65, dimensions.wallHeight / 2 + 0.16, dimensions.corridorWidth / 2]} color={palette.wall} />
      <Box size={[2.3, dimensions.wallHeight, 0.12]} position={[3.65, dimensions.wallHeight / 2 + 0.16, dimensions.corridorWidth / 2]} color={palette.wall} />
      <Box size={[5, 0.16, 3.3]} position={[0, 0.2, 2.85]} color="#c8c0b5" />
      <Box size={[2.25, 0.04, 1.05]} position={[0, 0.3, 1.86]} color="#78909a" roughness={0.95} />
      <Box size={[0.14, dimensions.wallHeight, 3.05]} position={[-1.42, dimensions.wallHeight / 2 + 0.16, elevator.z]} color="#747e83" metalness={0.32} />
      <Box size={[0.14, dimensions.wallHeight, 3.05]} position={[1.42, dimensions.wallHeight / 2 + 0.16, elevator.z]} color="#747e83" metalness={0.32} />
    </group>
  );
}

function Entrance() {
  return (
    <group position={[0, 0, -7.42]}>
      <Box size={[4.8, 0.14, 2.2]} position={[0, 2.82, -0.5]} color="#69777d" metalness={0.48} />
      <GlassBox size={[4.4, 2.7, 0.08]} position={[0, 1.48, 0.45]} opacity={0.32} />
      {[-1.2, 0, 1.2].map((x) => <Box key={x} size={[0.1, 2.75, 0.15]} position={[x, 1.48, 0.44]} color="#55636a" metalness={0.65} />)}
      <Box size={[4.4, 0.06, 1.85]} position={[0, 0.02, -0.35]} color="#c2c7c4" />
    </group>
  );
}

export function Floor({ index }) {
  const { dimensions, roomGrid, palette, stairs } = building;
  const plan = floorPlans[index];
  const endLength = dimensions.length / 2 - stairs.innerX;
  const endZ = dimensions.depth / 2 - stairs.halfWidth;
  return (
    <group position={[0, index * dimensions.floorHeight, 0]}>
      {/* The slab, with the stairwell cut out of every floor but the ground floor */}
      <Box size={[stairs.innerX * 2, 0.22, dimensions.depth]} position={[0, 0, 0]} color={palette.slab} />
      {[-1, 1].map((side) => (
        <group key={side}>
          {[-1, 1].map((z) => (
            <Box key={z} size={[endLength, 0.22, endZ]} position={[side * (stairs.innerX + endLength / 2), 0, z * (stairs.halfWidth + endZ / 2)]} color={palette.slab} />
          ))}
          {index === 0 && <Box size={[endLength, 0.22, stairs.halfWidth * 2]} position={[side * (stairs.innerX + endLength / 2), 0, 0]} color={palette.slab} />}
        </group>
      ))}
      <Box size={[stairs.innerX * 2, 0.045, dimensions.corridorWidth]} position={[0, 0.14, 0]} color={palette.corridor} roughness={0.94} />
      <Box size={[dimensions.length - 5.2, 0.045, 5.1]} position={[0, 0.14, 4.45]} color={palette.roomFloor} />
      <Box size={[dimensions.length - 5.2, 0.045, 5.1]} position={[0, 0.14, -4.45]} color={palette.roomFloor} />

      <Box size={[dimensions.length, 0.68, 0.18]} position={[0, 0.5, dimensions.depth / 2]} color="#d7d1c6" />
      <Box size={[dimensions.length, 0.48, 0.18]} position={[0, 3, dimensions.depth / 2]} color="#ded9d0" />
      <GlassBox size={[dimensions.length - 0.5, 1.95, 0.08]} position={[0, 1.73, dimensions.depth / 2 - 0.04]} opacity={0.28} />
      {Array.from({ length: 10 }, (_, i) => <Box key={i} size={[0.09, 2.35, 0.16]} position={[-15.3 + i * 3.4, 1.7, dimensions.depth / 2]} color="#68767d" metalness={0.58} />)}
      <Box size={[dimensions.length, 0.42, 0.16]} position={[0, 0.37, -dimensions.depth / 2]} color={palette.wallEdge} />
      {Array.from({ length: 10 }, (_, i) => <Box key={i} size={[0.12, dimensions.wallHeight, 0.2]} position={[-15.3 + i * 3.4, dimensions.wallHeight / 2 + 0.16, -dimensions.depth / 2]} color="#6e797e" metalness={0.42} />)}

      {roomGrid.dividerXs.map((x) => (
        <group key={x}>
          <Box size={[0.12, dimensions.wallHeight, dimensions.depth / 2 - dimensions.corridorWidth / 2]} position={[x, dimensions.wallHeight / 2 + 0.16, 4.12]} color={palette.wall} />
          <Box size={[0.12, dimensions.wallHeight, dimensions.depth / 2 - dimensions.corridorWidth / 2]} position={[x, dimensions.wallHeight / 2 + 0.16, -4.12]} color={palette.wall} />
        </group>
      ))}

      {roomGrid.centers.map((x, roomIndex) => (
        <group key={x}>
          <CorridorWall room={plan.north[roomIndex]} x={x} side={1} />
          <CorridorWall room={plan.south[roomIndex]} x={x} side={-1} />
          <RoomInterior room={plan.north[roomIndex]} x={x} side={1} />
          <RoomInterior room={plan.south[roomIndex]} x={x} side={-1} />
        </group>
      ))}
      <Core />
      <StairHall index={index} />
      {index === 0 && <Entrance />}
      {roomGrid.centers.map((x) => (
        <group key={x}>
          <Box size={[1.8, 0.06, 0.34]} position={[x, 3.12, 0]} color="#fff6d0" metalness={0.05} roughness={0.35} />
          <pointLight position={[x, 2.95, 0]} intensity={0.35} distance={5} color="#fff2c2" />
        </group>
      ))}
    </group>
  );
}

export function Roof() {
  const { dimensions } = building;
  return (
    <group position={[0, dimensions.floorCount * dimensions.floorHeight, 0]}>
      <Box size={[dimensions.length + 0.3, 0.28, dimensions.depth + 0.3]} position={[0, 0, 0]} color="#c7c9c7" />
      <Box size={[5.4, 1.8, 3.8]} position={[0, 1.02, 2.5]} color="#8a9498" metalness={0.2} />
      <Box size={[2.8, 0.55, 1.6]} position={[7.2, 0.42, 2.7]} color="#59666b" metalness={0.45} />
      <Box size={[2.8, 0.55, 1.6]} position={[-7.2, 0.42, 2.7]} color="#59666b" metalness={0.45} />
    </group>
  );
}
