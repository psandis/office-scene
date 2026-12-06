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
