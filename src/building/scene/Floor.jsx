import building from "../config/building.json";
import floorPlans from "../config/floors.json";
import { ReceptionDesk, RoomInterior } from "./Furniture";
import { crowd } from "./People";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { Box, GlassBox } from "./Primitives";
import { StairHall } from "./Stairs";
import NightLights from "./NightLights";
import time from "../config/time.json";
import { timeStore } from "../world/timeStore";
import { facadePanes, facadePosts, glassBottom, glassTop } from "../facade";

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
  // An open lobby has no wall toward the corridor.
  if (room.wall === "open") return null;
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

const dimensions = building.dimensions;

function Core({ index, openLiftLobby }) {
  const { dimensions, elevator, palette } = building;
  const wallY = dimensions.wallHeight / 2 + 0.16;
  return (
    <group>
      {index > 0 && (
        <group position={[0, wallY, -dimensions.corridorWidth / 2]}>
          <GlassBox size={[4.8, dimensions.wallHeight, 0.075]} position={[0, 0, 0]} color={palette.clearGlass} opacity={0.26} />
          <Box size={[4.8, 0.08, 0.11]} position={[0, -dimensions.wallHeight / 2 + 0.04, 0]} color={palette.frame} metalness={0.62} />
          <Box size={[4.8, 0.08, 0.11]} position={[0, dimensions.wallHeight / 2 - 0.04, 0]} color={palette.frame} metalness={0.62} />
          {[-2.4, 0, 2.4].map((x) => <Box key={x} size={[0.065, dimensions.wallHeight, 0.11]} position={[x, 0, 0]} color={palette.frame} metalness={0.62} />)}
        </group>
      )}
      {index > 0 && <Box size={[0.12, dimensions.wallHeight, 4.35]} position={[-2.4, wallY, -3.45]} color={palette.wall} />}
      {index > 0 && <Box size={[0.12, dimensions.wallHeight, 4.35]} position={[2.4, wallY, -3.45]} color={palette.wall} />}
      {/* The rooms beside the lift reach the glass of the shaft; the lobby wall runs from the shaft to the next room */}
      {[-1, 1].map((side) => (
        <group key={side}>
          {index > 0 && !(openLiftLobby && side === 1) && <Box size={[3.35, dimensions.wallHeight, 0.12]} position={[side * 3.125, wallY, dimensions.corridorWidth / 2]} color={palette.wall} />}
          {index > 0 && <Box size={[0.12, dimensions.wallHeight, dimensions.depth / 2 - (elevator.z + 1.55)]} position={[side * 1.45, dimensions.wallHeight / 2 + 0.16, (elevator.z + 1.55 + dimensions.depth / 2) / 2]} color={palette.wall} />}
        </group>
      ))}
      <Box size={[2.25, 0.03, 1.05]} position={[0, 0.18, 1.86]} color="#78909a" roughness={0.95} />
    </group>
  );
}

// The outside walls: glass from corner to corner and from floor to ceiling, framed by rails and posts.
function Facade({ index }) {
  const { palette } = building;
  const height = glassTop - glassBottom;
  const middle = (glassTop + glassBottom) / 2;
  return (
    <group>
      {facadePanes(index).map((pane) => {
        const length = pane.to - pane.from;
        const center = (pane.from + pane.to) / 2;
        const inward = -Math.sign(pane.fixed) * 0.04;
        const alongX = pane.axis === "x";
        const place = (offset, y) => (alongX ? [center, y, pane.fixed + offset] : [pane.fixed + offset, y, center]);
        const size = (thickness, tall) => (alongX ? [length, tall, thickness] : [thickness, tall, length]);
        return (
          <group key={`${pane.side}${pane.from}`}>
            <GlassBox size={size(0.08, height)} position={place(inward, middle)} color={palette.facadeGlass} opacity={0.4} roughness={0.05} />
            <Box size={size(0.14, 0.1)} position={place(inward, glassBottom + 0.05)} color={palette.frame} metalness={0.6} />
            <Box size={size(0.14, 0.1)} position={place(inward, glassTop - 0.05)} color={palette.frame} metalness={0.6} />
          </group>
        );
      })}
      {facadePosts(index).map(([x, z]) => (
        <Box key={`${x}/${z}`} size={[0.12, height, 0.12]} position={[x - Math.sign(x) * 0.03, middle, z - Math.sign(z) * 0.03]} color="#5c696f" metalness={0.55} />
      ))}
    </group>
  );
}

function DoorLeaf({ doorRef, x }) {
  const { palette } = building;
  return (
    <group ref={doorRef} position={[x, 1.39, -dimensions.depth / 2 - 0.1]}>
      <GlassBox size={[1.34, 2.4, 0.04]} position={[0, 0, 0]} color={palette.facadeGlass} opacity={0.22} roughness={0.04} />
      <Box size={[1.4, 0.07, 0.09]} position={[0, -1.22, 0]} color={palette.frame} metalness={0.7} />
      <Box size={[1.4, 0.07, 0.09]} position={[0, 1.22, 0]} color={palette.frame} metalness={0.7} />
      <Box size={[0.06, 2.45, 0.09]} position={[-0.68, 0, 0]} color={palette.frame} metalness={0.7} />
      <Box size={[0.06, 2.45, 0.09]} position={[0.68, 0, 0]} color={palette.frame} metalness={0.7} />
      <Box size={[0.04, 0.9, 0.05]} position={[x < 0 ? 0.5 : -0.5, 0, -0.07]} color="#d9dde0" metalness={0.8} roughness={0.2} />
    </group>
  );
}

// Two large glass doors that slide apart for anyone who comes near and close again, level with the path outside.
function Entrance() {
  const { palette } = building;
  const left = useRef();
  const right = useRef();
  const open = useRef(0);
  useFrame(({ clock }, realDelta) => {
    const delta = realDelta * Math.min(timeStore.pace, time.maxMotion);
    // Open while anyone who walks is within three metres of the doors.
    let near = false;
    crowd.forEach((body) => {
      if (Math.hypot(body.position.x, body.position.z + dimensions.depth / 2 + 0.1) < 3) near = true;
    });
    const wanted = near ? 1 : 0;
    open.current += (wanted - open.current) * Math.min(1, delta * 2.5);
    if (left.current) left.current.position.x = -(0.72 + 1.32 * open.current);
    if (right.current) right.current.position.x = 0.72 + 1.32 * open.current;
  });
  const z = -dimensions.depth / 2;
  return (
    <group>
      <Box size={[4.8, 0.12, 2.8]} position={[0, 3.05, z - 1.3]} color="#4b585e" metalness={0.5} />
      {[-2.15, 2.15].map((x) => <Box key={x} size={[0.12, 3, 0.12]} position={[x, 1.55, z - 2.55]} color="#4b585e" metalness={0.6} />)}
      <Box size={[3.2, 0.3, 0.14]} position={[0, 2.75, z - 0.05]} color={palette.frame} metalness={0.6} />
      <mesh position={[0, 2.75, z - 0.14]}>
        <boxGeometry args={[2.2, 0.14, 0.03]} />
        <meshStandardMaterial color="#f4fbff" emissive="#dff4ff" emissiveIntensity={1.4} />
      </mesh>
      {[-1.45, 1.45].map((x) => <Box key={x} size={[0.12, 2.75, 0.18]} position={[x, 1.52, z]} color={palette.frame} metalness={0.7} />)}
      <DoorLeaf doorRef={left} x={-0.72} />
      <DoorLeaf doorRef={right} x={0.72} />
    </group>
  );
}

export function Floor({ index }) {
  const { dimensions, roomGrid, palette, stairs, elevator } = building;
  const liftX = 1.4;
  const liftZ0 = elevator.z - 1.55;
  const liftZ1 = elevator.z + 1.55;
  const plan = floorPlans[index];
  const endLength = dimensions.length / 2 - stairs.innerX;
  const endZ = dimensions.depth / 2 - stairs.halfWidth;
  return (
    <group position={[0, index * dimensions.floorHeight, 0]}>
      <NightLights />
      {/* The slab, with the stairwell cut out of every floor but the ground floor */}
      {index === 0 ? (
        <Box size={[stairs.innerX * 2, 0.22, dimensions.depth]} position={[0, 0, 0]} color={palette.slab} />
      ) : (
        <group>
          {[-1, 1].map((side) => (
            <Box key={side} size={[stairs.innerX - liftX, 0.22, dimensions.depth]} position={[side * (stairs.innerX + liftX) / 2, 0, 0]} color={palette.slab} />
          ))}
          <Box size={[liftX * 2, 0.22, liftZ0 + dimensions.depth / 2]} position={[0, 0, (liftZ0 - dimensions.depth / 2) / 2]} color={palette.slab} />
          <Box size={[liftX * 2, 0.22, dimensions.depth / 2 - liftZ1]} position={[0, 0, (liftZ1 + dimensions.depth / 2) / 2]} color={palette.slab} />
        </group>
      )}
      {[-1, 1].map((side) => (
        <group key={side}>
          {[-1, 1].map((z) => (
            <Box key={z} size={[endLength, 0.22, endZ]} position={[side * (stairs.innerX + endLength / 2), 0, z * (stairs.halfWidth + endZ / 2)]} color={palette.slab} />
          ))}
          {index === 0 && <Box size={[endLength, 0.22, stairs.halfWidth * 2]} position={[side * (stairs.innerX + endLength / 2), 0, 0]} color={palette.slab} />}
        </group>
      ))}
      {index === 0 ? (
        <group>
          {[-1, 1].map((side) => (
            <Box key={side} size={[stairs.innerX - 9, 0.045, dimensions.corridorWidth]} position={[side * (9 + stairs.innerX) / 2, 0.14, 0]} color={palette.corridor} roughness={0.94} />
          ))}
          <Box size={[18, 0.045, 3.8]} position={[0, 0.14, 0]} color={palette.roomFloor} />
        </group>
      ) : (
        <Box size={[stairs.innerX * 2, 0.045, dimensions.corridorWidth]} position={[0, 0.14, 0]} color={palette.corridor} roughness={0.94} />
      )}
      {index === 0 ? (
        <Box size={[dimensions.length, 0.045, 5.1]} position={[0, 0.14, 4.45]} color={palette.roomFloor} />
      ) : (
        <group>
          {[-1, 1].map((side) => (
            <Box key={side} size={[dimensions.length / 2 - liftX, 0.045, 5.1]} position={[side * (dimensions.length / 2 + liftX) / 2, 0.14, 4.45]} color={palette.roomFloor} />
          ))}
          <Box size={[liftX * 2, 0.045, dimensions.depth / 2 - liftZ1]} position={[0, 0.14, (liftZ1 + dimensions.depth / 2) / 2]} color={palette.roomFloor} />
        </group>
      )}
      <Box size={[dimensions.length, 0.045, 5.1]} position={[0, 0.14, -4.45]} color={palette.roomFloor} />

      <Facade index={index} />

      {roomGrid.dividerXs.map((x) => (
        <group key={x}>
          <Box size={[0.12, dimensions.wallHeight, dimensions.depth / 2 - dimensions.corridorWidth / 2]} position={[x, dimensions.wallHeight / 2 + 0.16, 4.12]} color={palette.wall} />
          <Box size={[0.12, dimensions.wallHeight, dimensions.depth / 2 - dimensions.corridorWidth / 2]} position={[x, dimensions.wallHeight / 2 + 0.16, -4.12]} color={palette.wall} />
        </group>
      ))}

      {(plan.dividers?.north ?? []).map((x) => (
        <Box key={x} size={[0.12, dimensions.wallHeight, dimensions.depth / 2 - dimensions.corridorWidth / 2]} position={[x, dimensions.wallHeight / 2 + 0.16, 4.12]} color={palette.wall} />
      ))}
      {[["north", 1], ["south", -1]].flatMap(([name, side]) => plan[name].map((room, i) => {
        const extent = (plan.extents ?? roomGrid.extents)[name][i];
        const doorX = room.doorX ?? roomGrid.centers[i];
        return (
          <group key={`${name}${i}`}>
            <CorridorWall room={room} x={doorX} side={side} />
            <RoomInterior room={room} floor={index} x={(extent[0] + extent[1]) / 2} side={side} width={extent[1] - extent[0]} />
          </group>
        );
      }))}
      {false && roomGrid.centers.map((x, roomIndex) => {
        const middle = (side) => roomGrid.extents[side === 1 ? "north" : "south"][roomIndex].reduce((a, b) => a + b) / 2;
        return (
          <group key={x}>
            <CorridorWall room={plan.north[roomIndex]} x={x} side={1} />
            <CorridorWall room={plan.south[roomIndex]} x={x} side={-1} />
            <RoomInterior room={plan.north[roomIndex]} floor={index} x={middle(1)} side={1} />
            <RoomInterior room={plan.south[roomIndex]} floor={index} x={middle(-1)} side={-1} />
          </group>
        );
      })}
      <Core index={index} openLiftLobby={plan.openLiftLobby} />
      {index === 0 && <ReceptionDesk />}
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
