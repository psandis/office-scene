import { useMemo } from "react";
import * as THREE from "three";

export function Box({ size, position, color, opacity = 1, metalness = 0, roughness = 0.72, castShadow = true, receiveShadow = true }) {
  return (
    <mesh position={position} castShadow={castShadow} receiveShadow={receiveShadow}>
      <boxGeometry args={size} />
      <meshStandardMaterial
        color={color}
        transparent={opacity < 1}
        opacity={opacity}
        metalness={metalness}
        roughness={roughness}
        depthWrite={opacity >= 1}
      />
    </mesh>
  );
}

export function GlassBox({ size, position, color = "#8fbac2", opacity = 0.3, roughness = 0.14 }) {
  return (
    <mesh position={position} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshPhysicalMaterial
        color={color}
        transparent
        opacity={opacity}
        transmission={0.45}
        thickness={0.12}
        roughness={roughness}
        metalness={0.02}
        depthWrite={false}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

// Glass that darkens a little toward the top of every storey, and is clear below. The picture repeats once per
// storey so a tall shaft shows the same gentle gradient on each floor.
let gradient;
function gradientTexture() {
  if (gradient) return gradient;
  const canvas = document.createElement("canvas");
  canvas.width = 4;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  const fill = ctx.createLinearGradient(0, 128, 0, 0);
  fill.addColorStop(0, "rgba(185,220,226,0.10)");
  fill.addColorStop(0.55, "rgba(120,165,175,0.28)");
  fill.addColorStop(1, "rgba(22,42,52,0.62)");
  ctx.fillStyle = fill;
  ctx.fillRect(0, 0, 4, 128);
  gradient = new THREE.CanvasTexture(canvas);
  gradient.colorSpace = THREE.SRGBColorSpace;
  gradient.wrapT = THREE.RepeatWrapping;
  return gradient;
}

export function GradientGlass({ size, position, storeys = 1 }) {
  const map = useMemo(() => {
    const texture = gradientTexture().clone();
    texture.repeat.set(1, storeys);
    texture.needsUpdate = true;
    return texture;
  }, [storeys]);
  return (
    <mesh position={position} castShadow={false} receiveShadow>
      <boxGeometry args={size} />
      <meshPhysicalMaterial map={map} transparent roughness={0.06} metalness={0.05} depthWrite={false} side={THREE.DoubleSide} />
    </mesh>
  );
}
