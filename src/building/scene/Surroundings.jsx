import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import surroundings from "../config/surroundings.json";
import { bushes, flowers, rocks, trees } from "../park";
import { createBirch, createBush, createFlower, createFlowerHeart, createRock, createSpruce, createStem } from "../world/plantShapes";
import { Box } from "./Primitives";
import { ParkedCar } from "./Car";
import Traffic from "./Traffic";
import { atmosphere } from "../world/atmosphere";
import quality from "../../data/quality.json";
import useStore from "../../store";
import { glowTexture } from "./glow";
import Pond from "./Pond";
import Water from "./Water";

const { extent, tops, park } = surroundings;
const WIDTH = extent.x * 2;

// A flat slab spanning the whole width between two z values, its top at the given height.
function Strip({ z, top, color, thickness = 0.06, roughness = 0.95 }) {
  const depth = z[1] - z[0];
  return <Box size={[WIDTH, thickness, depth]} position={[0, top - thickness / 2, (z[0] + z[1]) / 2]} color={color} roughness={roughness} castShadow={false} />;
}

function Mark({ x, z, w, d, top, color = "#f1f1ec" }) {
  return <Box size={[w, 0.02, d]} position={[x, top + 0.012, z]} color={color} roughness={0.8} castShadow={false} />;
}

function Road() {
  const { road, bike, sidewalk, farSidewalk, lot, crosswalkX } = surroundings;
  const dashes = useMemo(() => Array.from({ length: 38 }, (_, i) => -extent.x + 3 + i * 4.8), []);
  const bays = Array.from({ length: lot.bays + 1 }, (_, i) => lot.bayX0 - lot.bayStep / 2 + i * lot.bayStep);
  // One bar every metre, each on the surface it crosses, from the far sidewalk to the near one.
  const crossing = [
    ...Array.from({ length: Math.floor(farSidewalk.z[1] - farSidewalk.z[0]) }, (_, i) => ({ z: farSidewalk.z[0] + 0.5 + i, top: tops.sidewalk })),
    ...Array.from({ length: Math.floor(road.z[1] - road.z[0]) }, (_, i) => ({ z: road.z[0] + 0.5 + i, top: tops.road })),
    ...Array.from({ length: Math.floor(bike.z[1] - bike.z[0]) }, (_, i) => ({ z: bike.z[0] + 0.5 + i, top: tops.bike })),
  ];
  return (
    <group>
      <Strip z={sidewalk.z} top={tops.sidewalk} color={sidewalk.color} />
      <Strip z={bike.z} top={tops.bike} color={bike.color} />
      <Strip z={road.z} top={tops.road} color={road.color} roughness={0.98} />
      <Strip z={farSidewalk.z} top={tops.sidewalk} color={farSidewalk.color} />
      <Strip z={lot.z} top={tops.lot} color={lot.color} roughness={0.98} />
      {dashes.map((x) => <Mark key={x} x={x} z={road.dashZ} w={2.4} d={0.14} top={tops.road} />)}
      <Mark x={0} z={road.z[1] + 0.12} w={WIDTH} d={0.12} top={tops.road} />
      <Mark x={0} z={road.z[0] - 0.12} w={WIDTH} d={0.12} top={tops.road} />
      {crossing.map(({ z, top }) => <Mark key={z} x={crosswalkX} z={z} w={3.2} d={0.5} top={top} />)}
      {bays.map((x) => <Mark key={x} x={x} z={(lot.bayZ[0] + lot.bayZ[1]) / 2} w={0.1} d={lot.bayZ[1] - lot.bayZ[0]} top={tops.lot} />)}
      <Mark x={lot.bayX0 + ((lot.bays - 1) * lot.bayStep) / 2} z={lot.bayZ[0]} w={lot.bayStep * lot.bays} d={0.1} top={tops.lot} />
    </group>
  );
}

const { cars, lamps } = surroundings;
const modelAt = (i) => cars.models[i % cars.models.length];

// The parking in front of the building: bays side by side, with cars in some of them.
function NearLots() {
  const { nearLots, parkedNear, lot } = surroundings;
  const top = -0.2;
  return nearLots.map((area, side) => {
    const width = area.x[1] - area.x[0];
    const count = Math.floor(width / lot.bayStep);
    const x0 = area.x[0] + (width - count * lot.bayStep) / 2;
    const depth = area.z[1] - area.z[0];
    const centreZ = (area.z[0] + area.z[1]) / 2;
    return (
      <group key={side}>
        <Box size={[width, 0.05, depth]} position={[(area.x[0] + area.x[1]) / 2, top - 0.025, centreZ]} color={lot.color} roughness={0.98} castShadow={false} />
        {Array.from({ length: count + 1 }, (_, i) => <Mark key={i} x={x0 + i * lot.bayStep} z={centreZ} w={0.1} d={depth - 0.4} top={top} />)}
        {parkedNear[side].map((i) => i < count && (
          <ParkedCar key={i} x={x0 + (i + 0.5) * lot.bayStep} z={centreZ} top={top} turn={Math.PI} model={modelAt(i * 3 + side * 5)} color={cars.colors[(i + side) % cars.colors.length]} />
        ))}
      </group>
    );
  });
}

function FarCars() {
  const { lot, parkedFar } = surroundings;
  return parkedFar.map((i) => (
    <ParkedCar key={i} x={lot.bayX0 + i * lot.bayStep} z={(lot.bayZ[0] + lot.bayZ[1]) / 2} top={tops.lot} turn={0} model={modelAt(i * 2 + 1)} color={cars.colors[i % cars.colors.length]} />
  ));
}

// A street lamp that lights up as it grows dark: the lamp head glows and, near the middle of the scene, throws light.
function Lamp({ x, z, y = tops.sidewalk, lit = true }) {
  const head = useRef();
  const lamp = useRef();
  const spot = useRef();
  const { light } = lamps;
  const real = quality.levels[useStore((s) => s.quality)].realLamps && Math.abs(x) <= light.within;
  useFrame(() => {
    const level = Math.max(0, Math.min(1, (atmosphere.dark.value - light.from) / (light.full - light.from)));
    if (head.current) head.current.material.emissiveIntensity = 0.15 + level * 6;
    if (spot.current) spot.current.intensity = level * light.intensity;
    if (lamp.current) {
      lamp.current.visible = level > 0.02;
      lamp.current.material.opacity = level * light.strength;
    }
  });
  return (
    <group position={[x, y, z]}>
      <mesh position={[0, 2.2, 0]} castShadow><cylinderGeometry args={[0.05, 0.07, 4.4, 8]} /><meshStandardMaterial color="#3a4248" roughness={0.6} metalness={0.4} /></mesh>
      <mesh position={[0.45, 4.3, 0]}><boxGeometry args={[1, 0.1, 0.22]} /><meshStandardMaterial color="#3a4248" /></mesh>
      <mesh ref={head} position={[0.85, 4.2, 0]}><boxGeometry args={[0.6, 0.08, 0.3]} /><meshStandardMaterial color="#fff2c4" emissive="#ffe9a6" emissiveIntensity={0.15} /></mesh>
      {lit && real && <pointLight ref={spot} position={[0.85, 4.0, 0]} intensity={0} distance={light.reach} color={light.color} />}
      {lit && <mesh ref={lamp} rotation={[-Math.PI / 2, 0, 0]} position={[0.85, 0.04, 0]} visible={false}><planeGeometry args={[light.pool, light.pool]} /><meshBasicMaterial map={glowTexture()} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} color={light.color} toneMapped={false} /></mesh>}
    </group>
  );
}

function BusStop() {
  const { busStopX, sidewalk } = surroundings;
  const z = sidewalk.z[0] - 1.4;
  const glass = "#9fcbd2";
  return (
    <group position={[busStopX, tops.sidewalk, z]}>
      <Box size={[3.6, 0.1, 1.5]} position={[0, 2.5, 0]} color="#2f4a58" />
      {[-1.7, 1.7].map((x) => <Box key={x} size={[0.08, 2.5, 0.08]} position={[x, 1.25, 0.6]} color="#3a4248" />)}
      <mesh position={[0, 1.2, 0.62]}><boxGeometry args={[3.3, 2.2, 0.03]} /><meshStandardMaterial color={glass} transparent opacity={0.28} depthWrite={false} /></mesh>
      <mesh position={[-1.75, 1.2, 0]}><boxGeometry args={[0.03, 2.2, 1.2]} /><meshStandardMaterial color={glass} transparent opacity={0.28} depthWrite={false} /></mesh>
      <Box size={[2.2, 0.08, 0.45]} position={[0, 0.5, 0.35]} color="#8a6a48" />
      <Box size={[0.06, 3.2, 0.06]} position={[2.5, 1.6, -0.4]} color="#3a4248" />
      <Box size={[0.7, 0.7, 0.05]} position={[2.5, 3.1, -0.4]} color="#f2c230" />
    </group>
  );
}

// Draws one shape many times over, each copy in its own colour.
function Copies({ geometry, items, shadows = true }) {
  const ref = useRef();
  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    items.forEach((item, i) => {
      dummy.position.set(item.x, tops.park + (item.lift ?? 0), item.z);
      dummy.rotation.set(0, item.turn, 0);
      dummy.scale.setScalar(item.scale);
      dummy.updateMatrix();
      ref.current.setMatrixAt(i, dummy.matrix);
      ref.current.setColorAt(i, color.set(item.color));
    });
    ref.current.instanceMatrix.needsUpdate = true;
    ref.current.instanceColor.needsUpdate = true;
    ref.current.computeBoundingSphere();
  }, [items]);
  return (
    <instancedMesh ref={ref} args={[geometry, undefined, items.length]} castShadow={shadows} receiveShadow>
      <meshStandardMaterial vertexColors roughness={0.9} side={THREE.DoubleSide} />
    </instancedMesh>
  );
}

const white = (items) => items.map((item) => ({ ...item, color: "#ffffff" }));

function Plants() {
  const shapes = useMemo(() => ({
    spruce: createSpruce(), birch: createBirch(51), bush: createBush(52), rock: createRock(),
    flower: createFlower(), stem: createStem(), heart: createFlowerHeart(),
  }), []);
  const treeList = useMemo(trees, []);
  const spruces = treeList.filter((t) => !t.birch);
  const birches = treeList.filter((t) => t.birch);
  const bushList = useMemo(bushes, []);
  const rockList = useMemo(rocks, []);
  const flowerList = useMemo(flowers, []);
  return (
    <group>
      <Copies geometry={shapes.spruce.wood} items={white(spruces)} />
      <Copies geometry={shapes.spruce.leaves} items={spruces} />
      <Copies geometry={shapes.birch.wood} items={white(birches)} />
      <Copies geometry={shapes.birch.leaves} items={birches} />
      <Copies geometry={shapes.bush} items={bushList} />
      <Copies geometry={shapes.rock} items={rockList} />
      <Copies geometry={shapes.flower} items={flowerList} shadows={false} />
      <Copies geometry={shapes.stem} items={white(flowerList)} shadows={false} />
      <Copies geometry={shapes.heart} items={white(flowerList)} shadows={false} />
    </group>
  );
}

function Bench({ x, z, turn }) {
  return (
    <group position={[x, tops.park, z]} rotation={[0, turn, 0]}>
      <Box size={[1.7, 0.08, 0.5]} position={[0, 0.5, 0]} color="#8a6a48" />
      <Box size={[1.7, 0.45, 0.06]} position={[0, 0.8, 0.22]} color="#8a6a48" />
      {[-0.7, 0.7].map((dx) => <Box key={dx} size={[0.08, 0.5, 0.45]} position={[dx, 0.25, 0]} color="#3a4248" />)}
    </group>
  );
}

export default function Surroundings() {
  const { ground, apron } = surroundings;
  const depth = extent.zMax - extent.zMin;
  return (
    <group>
      <Box size={[WIDTH, 0.22, depth]} position={[0, tops.ground - 0.11, (extent.zMin + extent.zMax) / 2]} color={ground} roughness={1} />
      <Box size={[43, 0.08, 23]} position={[0, tops.apron - 0.04, 0]} color={apron} />
      <Road />
      {park.paths.map((p, i) => (
        <Box key={i} size={[p.x[1] - p.x[0], 0.02, p.z[1] - p.z[0]]} position={[(p.x[0] + p.x[1]) / 2, tops.park - 0.01 + 0.004, (p.z[0] + p.z[1]) / 2]} color="#dccfae" roughness={1} castShadow={false} />
      ))}
      <Water />
      <Pond />
      <Plants />
      {park.benches.map(([x, z, turn], i) => <Bench key={i} x={x} z={z} turn={turn} />)}
      {lamps.xs.map((x) => <Lamp key={x} x={x} z={lamps.z} />)}
      {lamps.extra.map(([x, z, y]) => <Lamp key={`${x}${z}`} x={x} z={z} y={y} />)}
      <BusStop />
      <NearLots />
      <FarCars />
      <Traffic />
    </group>
  );
}
