import { useMemo } from "react";
import * as THREE from "three";
import decor from "../config/decor.json";
import { seeded } from "../brain/random";
import { Box } from "./Primitives";

// The part of the year, from the date; ?season=winter in the address shows another for a look.
export function currentSeason() {
  const asked = new URLSearchParams(window.location.search).get("season");
  if (asked && decor.seasons[asked]) return asked;
  const month = new Date().getMonth();
  return Object.entries(decor.seasons).find(([, months]) => months.includes(month))?.[0] ?? "winter";
}

export const season = currentSeason();

// A rug lying on the carpet.
export function Rug({ x, z, w, d, color }) {
  return <Box size={[w, 0.015, d]} position={[x, 0.008, z]} color={color} roughness={1} castShadow={false} />;
}

// A painting: coloured shapes on a canvas in a frame. The seed picks the colours and the shapes.
export function Art({ position, rotation = [0, 0, 0], seed = 1, size = decor.art.size, flat = false }) {
  const texture = useMemo(() => {
    const random = seeded(seed * 7919);
    const palette = decor.art.palettes[seed % decor.art.palettes.length];
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 190;
    const g = canvas.getContext("2d");
    g.fillStyle = palette[Math.floor(random() * palette.length)];
    g.fillRect(0, 0, 256, 190);
    for (let i = 0; i < 6; i++) {
      g.fillStyle = palette[Math.floor(random() * palette.length)];
      if (random() < 0.5) g.fillRect(random() * 200, random() * 140, 30 + random() * 90, 20 + random() * 70);
      else {
        g.beginPath();
        g.arc(random() * 256, random() * 190, 14 + random() * 44, 0, Math.PI * 2);
        g.fill();
      }
    }
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    return map;
  }, [seed]);
  return (
    <group position={position} rotation={rotation}>
      <Box size={[size[0] + 0.08, size[1] + 0.08, 0.04]} position={[0, 0, 0]} color={decor.art.frame} />
      <mesh position={[0, 0, 0.022]}>
        <planeGeometry args={size} />
        <meshStandardMaterial map={texture} roughness={0.8} />
      </mesh>
    </group>
  );
}

// Cups of coffee on a table.
export function Cups({ x, z, top, count = decor.cups.perTable, spread = 0.5, seed = 1 }) {
  const random = seeded(seed * 104729);
  const { radius, height, color, coffee } = decor.cups;
  return Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2 + random();
    return (
      <group key={i} position={[x + Math.cos(angle) * spread, top, z + Math.sin(angle) * spread]}>
        <mesh position={[0, height / 2, 0]} castShadow><cylinderGeometry args={[radius, radius * 0.8, height, 10]} /><meshStandardMaterial color={color} roughness={0.5} /></mesh>
        <mesh position={[0, height - 0.004, 0]}><cylinderGeometry args={[radius * 0.86, radius * 0.86, 0.006, 10]} /><meshStandardMaterial color={coffee} roughness={0.3} /></mesh>
      </group>
    );
  });
}

export function Mug({ position }) {
  const { radius, height, color } = decor.mug;
  return (
    <mesh position={[position[0], position[1] + height / 2, position[2]]} castShadow>
      <cylinderGeometry args={[radius, radius, height, 10]} />
      <meshStandardMaterial color={color} roughness={0.5} />
    </mesh>
  );
}

// A flipchart on a stand, with a few scribbles on the paper.
export function Flipchart({ position, rotation = 0 }) {
  const { board, legs, color, frame } = decor.flipchart;
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      {[[-0.28, 0.18], [0.28, 0.18], [0, -0.22]].map(([x, z], i) => (
        <mesh key={i} position={[x * 0.9, legs / 2, z * 0.5]} rotation={[z * 0.15, 0, -x * 0.25]} castShadow>
          <cylinderGeometry args={[0.012, 0.012, legs, 6]} />
          <meshStandardMaterial color={frame} metalness={0.5} roughness={0.4} />
        </mesh>
      ))}
      <Box size={[board[0] + 0.04, board[1] + 0.04, 0.03]} position={[0, legs - 0.2, 0]} color={frame} />
      <Box size={[board[0], board[1], 0.02]} position={[0, legs - 0.2, 0.02]} color={color} roughness={0.9} />
      {[0.22, 0.05, -0.12].map((y, i) => <Box key={i} size={[0.5 - i * 0.12, 0.018, 0.005]} position={[-0.05, legs - 0.2 + y, 0.034]} color={["#2f6f8a", "#c4553a", "#1d2a32"][i]} castShadow={false} />)}
    </group>
  );
}

// A standing lamp with a warm shade.
export function FloorLamp({ position }) {
  const { pole, shade, color, emissive } = decor.lamp;
  return (
    <group position={position}>
      <mesh position={[0, 0.02, 0]}><cylinderGeometry args={[0.16, 0.18, 0.04, 14]} /><meshStandardMaterial color="#2b3238" metalness={0.5} /></mesh>
      <mesh position={[0, pole / 2, 0]} castShadow><cylinderGeometry args={[0.014, 0.014, pole, 6]} /><meshStandardMaterial color="#2b3238" metalness={0.5} /></mesh>
      <mesh position={[0, pole + shade / 2 - 0.05, 0]}>
        <cylinderGeometry args={[shade * 0.5, shade * 0.7, shade, 14, 1, true]} />
        <meshStandardMaterial color={color} emissive={emissive} emissiveIntensity={0.5} side={THREE.DoubleSide} roughness={0.9} />
      </mesh>
    </group>
  );
}

// What the time of year brings: a Christmas tree in winter, a vase of flowers in the other seasons.
export function Seasonal({ position, seed = 1 }) {
  const entry = decor.seasonal[season];
  if (entry.tree) {
    const { height, colors, star } = entry.tree;
    const random = seeded(seed * 31);
    return (
      <group position={position}>
        <mesh position={[0, 0.15, 0]} castShadow><cylinderGeometry args={[0.06, 0.08, 0.3, 8]} /><meshStandardMaterial color="#5a3e2a" /></mesh>
        {[0, 1, 2].map((tier) => (
          <mesh key={tier} position={[0, 0.55 + tier * 0.55, 0]} castShadow>
            <coneGeometry args={[0.62 - tier * 0.17, 0.85, 10]} />
            <meshStandardMaterial color="#2f6f3a" roughness={0.9} />
          </mesh>
        ))}
        {Array.from({ length: 12 }, (_, i) => {
          const level = random();
          const angle = random() * Math.PI * 2;
          const radius = (0.5 - level * 0.38) * 0.9;
          return (
            <mesh key={i} position={[Math.cos(angle) * radius, 0.45 + level * 1.25, Math.sin(angle) * radius]}>
              <sphereGeometry args={[0.045, 8, 6]} />
              <meshStandardMaterial color={colors[i % colors.length]} roughness={0.3} metalness={0.4} />
            </mesh>
          );
        })}
        <mesh position={[0, height - 0.12, 0]}><octahedronGeometry args={[0.1, 0]} /><meshStandardMaterial color={star} emissive={star} emissiveIntensity={0.9} /></mesh>
      </group>
    );
  }
  const { colors } = entry.vase;
  return (
    <group position={position}>
      <mesh position={[0, 0.16, 0]} castShadow><cylinderGeometry args={[0.07, 0.1, 0.32, 10]} /><meshStandardMaterial color="#d8d2c8" roughness={0.6} /></mesh>
      {colors.flatMap((c, i) => [0, 1, 2].map((k) => (
        <mesh key={`${i}${k}`} position={[(i - 1) * 0.07 + (k - 1) * 0.03, 0.42 + k * 0.07, (k - 1) * 0.05]}>
          <sphereGeometry args={[0.055, 8, 6]} />
          <meshStandardMaterial color={c} roughness={0.7} />
        </mesh>
      )))}
    </group>
  );
}
