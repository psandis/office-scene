import building from "../config/building.json";
import { Box } from "./Primitives";
import { PeopleOutside } from "./People";
import { Story } from "./Story";
import { Walkers } from "./Walker";

function Tree({ position, scale = 1 }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 1.4, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.16, 0.24, 2.8, 8]} />
        <meshStandardMaterial color="#75533a" roughness={0.95} />
      </mesh>
      <mesh position={[0, 3.2, 0]} castShadow receiveShadow>
        <dodecahedronGeometry args={[1.3, 0]} />
        <meshStandardMaterial color="#4f7258" roughness={0.9} />
      </mesh>
      <mesh position={[0.7, 2.8, 0.2]} castShadow receiveShadow>
        <dodecahedronGeometry args={[0.8, 0]} />
        <meshStandardMaterial color="#5f8266" roughness={0.9} />
      </mesh>
    </group>
  );
}

export default function Site() {
  const { site } = building;
  return (
    <group>
      <Box size={[site.groundSize[0], 0.22, site.groundSize[1]]} position={[0, -0.43, 0]} color="#879a82" />
      <Box size={[site.buildingApron[0], 0.08, site.buildingApron[1]]} position={[0, -0.27, 0]} color="#c8cbc5" />
      <Box size={[site.groundSize[0], 0.12, 13]} position={[0, -0.28, site.roadZ]} color="#596369" roughness={0.98} />
      <Box size={[30, 0.09, 7.4]} position={[0, -0.2, site.entrancePathZ - 0.2]} color="#bfc4c1" />
      {site.treeXs.map((x, index) => (
        <Tree key={x} position={[x, -0.28, index % 2 === 0 ? 11 : 14]} scale={0.9 + (index % 2) * 0.12} />
      ))}
      {site.parkingXs.map((x) => (
        <Box key={x} size={[0.08, 0.025, 5.2]} position={[x, -0.2, -18.8]} color="#d9ddd9" castShadow={false} />
      ))}
      <Box size={[48, 0.03, 0.12]} position={[0, -0.2, -16.2]} color="#d9ddd9" castShadow={false} />
      <Box size={[48, 0.03, 0.12]} position={[0, -0.2, -21.4]} color="#d9ddd9" castShadow={false} />
      <PeopleOutside />
      <Walkers />
      <Story />
    </group>
  );
}
