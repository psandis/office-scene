import { RoundedBox } from "@react-three/drei";
import surroundings from "../config/surroundings.json";
import { Box } from "./Primitives";

const { bus } = surroundings;
const { colors: c } = bus;

// A city bus built from solids: nose toward +z, doors on the side the sidewalk is on, the ground at its feet.
export function BusModel() {
  const half = bus.length / 2;
  return (
    <group>
      <RoundedBox args={[bus.width, bus.height - 0.5, bus.length]} radius={0.22} smoothness={3} position={[0, 0.5 + (bus.height - 0.5) / 2, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={c.body} roughness={0.55} metalness={0.2} />
      </RoundedBox>
      <Box size={[bus.width + 0.02, 0.5, bus.length - 0.3]} position={[0, 0.85, 0]} color={c.stripe} roughness={0.6} />
      <Box size={[bus.width + 0.03, 0.95, bus.length - 1.4]} position={[0, 2.05, -0.2]} color={c.glass} roughness={0.12} metalness={0.4} castShadow={false} />
      <Box size={[bus.width - 0.3, 1.0, 0.06]} position={[0, 2.05, half + 0.01]} color={c.glass} roughness={0.12} metalness={0.4} castShadow={false} />
      <Box size={[bus.width - 0.5, 0.28, 0.06]} position={[0, 2.82, half + 0.02]} color={c.sign} castShadow={false} />
      <Box size={[bus.width - 0.6, 0.18, bus.length - 1.2]} position={[0, bus.height + 0.05, 0]} color={c.roof} />
      <Box size={[0.06, 1.75, 1.15]} position={[bus.doorSide * (bus.width / 2 + 0.01), 1.35, bus.doorAt]} color={c.glass} roughness={0.15} castShadow={false} />
      {[-0.7, 0.7].map((x) => <Box key={x} size={[0.4, 0.16, 0.06]} position={[x, 0.95, half + 0.02]} color="#fff3c9" castShadow={false} />)}
      {[-0.7, 0.7].map((x) => <Box key={x} size={[0.4, 0.16, 0.06]} position={[x, 0.95, -half - 0.02]} color="#b3262b" castShadow={false} />)}
      {[[-1, 3], [1, 3], [-1, -3], [1, -3]].map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x * (bus.width / 2 - 0.05), 0.5, z]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.5, 0.5, 0.3, 14]} />
          <meshStandardMaterial color="#1b1f22" roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}
