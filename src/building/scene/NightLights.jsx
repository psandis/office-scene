import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import building from "../config/building.json";
import { atmosphere } from "../world/atmosphere";
import quality from "../../data/quality.json";
import useStore from "../../store";
import { glowTexture } from "./glow";

const { dimensions, lights } = building;

// The lights of a floor: bars along the ceiling of the corridor and the rooms, and a warm glow on the floor. They come
// on as it grows dark, so the building glows through its glass at night. The glow is a flat soft shape that is added to
// the floor: real lamps would have to be counted for every pixel of the picture, and there are far too many of them.
export default function NightLights() {
  const bars = useRef([]);
  const glows = useRef([]);
  const lamps = useRef([]);
  const real = quality.levels[useStore((s) => s.quality)].realLamps;
  const y = dimensions.wallHeight + 0.1;

  useFrame(() => {
    const level = Math.max(0, Math.min(1, (atmosphere.dark.value - lights.from) / (lights.full - lights.from)));
    bars.current.forEach((mesh) => { if (mesh) mesh.material.emissiveIntensity = level * lights.glow; });
    lamps.current.forEach((lamp) => { if (lamp) lamp.intensity = level * lights.lamp; });
    glows.current.forEach((mesh) => {
      if (!mesh) return;
      mesh.visible = level > 0.02;
      mesh.material.opacity = level * lights.floorGlow;
    });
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
      {real && lights.lampX.map((x) => (
        <pointLight key={`lamp${x}`} ref={(el) => { lamps.current[lights.lampX.indexOf(x)] = el; }} position={[x, dimensions.wallHeight - 0.3, 0]} intensity={0} distance={lights.lampReach} color={lights.glowColor} />
      ))}
      {lights.lampX.map((x, i) => (
        <mesh key={x} ref={(el) => { glows.current[i] = el; }} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.19, 0]} visible={false}>
          <planeGeometry args={[lights.glowSize, lights.glowSize * 0.8]} />
          <meshBasicMaterial map={glowTexture()} transparent opacity={0} depthWrite={false} blending={2} color={lights.glowColor} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}
