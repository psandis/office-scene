import { useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import building from "../config/building.json";
import floors from "../config/floors.json";
import { elevatorTargetY } from "../elevatorMotion";
import time from "../config/time.json";
import { timeStore } from "../world/timeStore";
import { Box, GlassBox, GradientGlass } from "./Primitives";

function GlassDoor({ doorRef = undefined, x }) {
  const { palette } = building;
  return (
    <group ref={doorRef} position={[x, 1.4, -1.32]}>
      <GlassBox size={[0.98, 2.48, 0.065]} position={[0, 0, 0]} color={palette.clearGlass} opacity={0.24} roughness={0.08} />
      <Box size={[1.06, 0.055, 0.085]} position={[0, -1.26, 0]} color={palette.frame} metalness={0.72} roughness={0.22} />
      <Box size={[1.06, 0.055, 0.085]} position={[0, 1.26, 0]} color={palette.frame} metalness={0.72} roughness={0.22} />
      <Box size={[0.055, 2.56, 0.085]} position={[-0.51, 0, 0]} color={palette.frame} metalness={0.72} roughness={0.22} />
      <Box size={[0.055, 2.56, 0.085]} position={[0.51, 0, 0]} color={palette.frame} metalness={0.72} roughness={0.22} />
    </group>
  );
}

export function Elevator({ floor, onArrive }) {
  const { dimensions, elevator } = building;
  const cabin = useRef();
  const leftDoor = useRef();
  const rightDoor = useRef();
  const notifiedFloor = useRef(0);
  const phase = useRef("open");
  const targetY = elevatorTargetY(floor);

  useEffect(() => {
    notifiedFloor.current = -1;
    phase.current = "closing";
  }, [floor]);

  useFrame((_, realDelta) => {
    const delta = realDelta * Math.min(timeStore.pace, time.maxMotion);
    if (!cabin.current || !leftDoor.current || !rightDoor.current) return;
    const opening = phase.current === "open" || phase.current === "opening";
    const offset = opening ? elevator.doorOpenOffset : 0;
    leftDoor.current.position.x = THREE.MathUtils.damp(leftDoor.current.position.x, -0.56 - offset, elevator.doorSpeed, delta);
    rightDoor.current.position.x = THREE.MathUtils.damp(rightDoor.current.position.x, 0.56 + offset, elevator.doorSpeed, delta);

    const doorsClosed = Math.abs(leftDoor.current.position.x + 0.56) < 0.015
      && Math.abs(rightDoor.current.position.x - 0.56) < 0.015;
    if (phase.current === "closing" && doorsClosed) phase.current = "moving";

    if (phase.current === "moving") {
      const difference = targetY - cabin.current.position.y;
      cabin.current.position.y = THREE.MathUtils.damp(cabin.current.position.y, targetY, elevator.travelSpeed, delta);
      if (Math.abs(difference) < elevator.arrivalTolerance) {
        cabin.current.position.y = targetY;
        phase.current = "opening";
        if (notifiedFloor.current !== floor) {
          notifiedFloor.current = floor;
          onArrive?.(floor);
        }
      }
    }

    const doorsOpen = Math.abs(leftDoor.current.position.x + 0.56 + elevator.doorOpenOffset) < 0.02
      && Math.abs(rightDoor.current.position.x - 0.56 - elevator.doorOpenOffset) < 0.02;
    if (phase.current === "opening" && doorsOpen) phase.current = "open";
  });

  const shaftHeight = dimensions.floorHeight * dimensions.floorCount + 0.4;
  const shaftCenterY = dimensions.floorHeight * dimensions.floorCount / 2;

  return (
    <group position={[elevator.x, 0, elevator.z]}>
      <GradientGlass size={[0.08, shaftHeight, 3.1]} position={[-1.32, shaftCenterY, 0]} storeys={dimensions.floorCount} />
      <GradientGlass size={[0.08, shaftHeight, 3.1]} position={[1.32, shaftCenterY, 0]} storeys={dimensions.floorCount} />
      <GradientGlass size={[2.78, shaftHeight, 0.08]} position={[0, shaftCenterY, 1.52]} storeys={dimensions.floorCount} />
      {[[-1.32, -1.55], [1.32, -1.55], [-1.32, 1.52], [1.32, 1.52]].map(([x, z]) => (
        <Box key={`${x}${z}`} size={[0.12, shaftHeight, 0.12]} position={[x, shaftCenterY, z]} color="#4a545a" metalness={0.6} />
      ))}

      <group ref={cabin} position={[0, elevator.baseY, 0]}>
        <Box size={[elevator.width, 0.16, elevator.depth]} position={[0, 0, 0]} color="#434d53" metalness={0.62} />
        <Box size={[elevator.width, 0.13, elevator.depth]} position={[0, 2.78, 0]} color="#dfe4e5" metalness={0.28} />
        <GradientGlass size={[0.06, 2.7, elevator.depth]} position={[-1.16, 1.4, 0]} />
        <GradientGlass size={[0.06, 2.7, elevator.depth]} position={[1.16, 1.4, 0]} />
        <GradientGlass size={[elevator.width, 2.7, 0.06]} position={[0, 1.4, 1.31]} />
        <GlassDoor doorRef={leftDoor} x={-0.56} />
        <GlassDoor doorRef={rightDoor} x={0.56} />
        <pointLight position={[0, 2.5, 0]} intensity={1.4} distance={5} color="#fff4d4" />
      </group>

      {floors.map((item, index) => (
        <group key={item.number} position={[0, index * dimensions.floorHeight, -1.44]}>
          <Box size={[2.86, 0.18, 0.18]} position={[0, 2.84, 0]} color="#606a70" metalness={0.55} />
          <Box size={[0.18, 2.85, 0.18]} position={[-1.34, 1.43, 0]} color="#606a70" metalness={0.55} />
          <Box size={[0.18, 2.85, 0.18]} position={[1.34, 1.43, 0]} color="#606a70" metalness={0.55} />
          <Box size={[0.18, 0.32, 0.08]} position={[1.65, 1.25, -0.02]} color="#20272b" metalness={0.45} />
        </group>
      ))}
    </group>
  );
}

// The lift as seen when one floor is looked at: the cabin stands at this floor with its doors open, with a floor
// to step onto, three glass walls and the shaft around it.
export function ElevatorSlice() {
  const { elevator, dimensions } = building;
  const open = 0.56 + elevator.doorOpenOffset;
  return (
    <group position={[elevator.x, 0, elevator.z]}>
      <GradientGlass size={[0.08, dimensions.floorHeight, 3.1]} position={[-1.32, dimensions.floorHeight / 2, 0]} />
      <GradientGlass size={[0.08, dimensions.floorHeight, 3.1]} position={[1.32, dimensions.floorHeight / 2, 0]} />
      <GradientGlass size={[2.78, dimensions.floorHeight, 0.08]} position={[0, dimensions.floorHeight / 2, 1.52]} />
      {[[-1.32, -1.55], [1.32, -1.55], [-1.32, 1.52], [1.32, 1.52]].map(([x, z]) => (
        <Box key={`${x}${z}`} size={[0.12, dimensions.floorHeight, 0.12]} position={[x, dimensions.floorHeight / 2, z]} color="#4a545a" metalness={0.6} />
      ))}
      <group position={[0, elevator.baseY, 0]}>
        <Box size={[elevator.width, 0.16, elevator.depth]} position={[0, 0, 0]} color="#434d53" metalness={0.62} />
        <GradientGlass size={[0.06, 2.7, elevator.depth]} position={[-1.16, 1.4, 0]} />
        <GradientGlass size={[0.06, 2.7, elevator.depth]} position={[1.16, 1.4, 0]} />
        <GradientGlass size={[elevator.width, 2.7, 0.06]} position={[0, 1.4, 1.31]} />
        <GlassDoor x={-open} />
        <GlassDoor x={open} />
      </group>
    </group>
  );
}
