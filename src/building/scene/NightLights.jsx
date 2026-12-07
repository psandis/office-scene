import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import building from "../config/building.json";
import { atmosphere } from "../world/atmosphere";

const { dimensions, lights } = building;

// The lights of a floor: bars along the ceiling of the corridor and the rooms, and two lamps that light the floor.
// They come on as it grows dark, so the building glows through its glass at night.
export default function NightLights() {
  const bars = useRef([]);
  const lamps = useRef([]);
  const y = dimensions.wallHeight + 0.1;

  useFrame(() => {
    const level = Math.max(0, Math.min(1, (atmosphere.dark.value - lights.from) / (lights.full - lights.from)));
    bars.current.forEach((mesh) => { if (mesh) mesh.material.emissiveIntensity = level * lights.glow; });
    lamps.current.forEach((lamp) => { if (lamp) lamp.intensity = level * lights.lamp; });
  });

  return (
    <group>
      {lights.barsX.map((x, i) => (
        <group key={x}>
          <mesh ref={(el) => { bars.current[i * 3] = el; }} position={[x, y, 0]}>
            <boxGeometry args={[lights.barLength, 0.04, 0.18]} />
            <meshStandardMaterial color="#fff6dc" emissive="#ffe9b0" emissiveIntensity={0} />
          </mesh>
          {[-1, 1].map((side, k) => (
            <mesh key={side} ref={(el) => { bars.current[i * 3 + 1 + k] = el; }} position={[x, y, side * lights.roomZ]}>
              <boxGeometry args={[lights.barLength, 0.04, 0.18]} />
              <meshStandardMaterial color="#fff6dc" emissive="#ffe9b0" emissiveIntensity={0} />
            </mesh>
          ))}
        </group>
      ))}
      {lights.lampX.map((x, i) => (
        <pointLight key={x} ref={(el) => { lamps.current[i] = el; }} position={[x, dimensions.wallHeight - 0.3, 0]} intensity={0} distance={lights.lampReach} color="#ffe2a8" />
      ))}
    </group>
  );
}
