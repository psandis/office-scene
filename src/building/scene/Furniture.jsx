import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import nav from "../config/navigation.json";
import { chairOut } from "../brain/registry";
import peopleConfig from "../config/people.json";
import { Box } from "./Primitives";
import { Person } from "./People";
import { Bubble } from "./Walker";
import { PLANT, RECEPTION, SOFA, TABLE, seatingPlan, wallSofaZ } from "../lobby";
import { MEETING_CHAIR, MEETING_TABLE, meetingLayout } from "../meeting";
import { workLayout } from "../work";
import decor from "../config/decor.json";
import { loungeDecor, meetingDecor, workDecor } from "../decorPlan";
import { Art, Cups, FloorLamp, Flipchart, Mug, Rug, Seasonal } from "./Decor";

const FURNITURE_SCALE = 0.2;
// The carpet of a room lies 0.1625 above its floor group; the furniture stands on it, not in it.
const CARPET_TOP = 0.1675;

function FurnitureModel({ file, position, rotation = 0, scale = 1 }) {
  const { scene } = useGLTF(`${import.meta.env.BASE_URL}models/building/kenney/${file}.glb`);
  const model = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    return clone;
  }, [scene]);

  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <primitive object={model} scale={FURNITURE_SCALE * scale} />
    </group>
  );
}

function Chair({ position, rotation = 0 }) {
  return <FurnitureModel file="chairDesk" position={position} rotation={rotation} />;
}

// A chair someone can sit on: it is pulled back from the table while its person sits down or stands up.
function SeatChair({ seat, position, rotation = 0 }) {
  const ref = useRef();
  const back = { x: Math.sin(rotation), z: Math.cos(rotation) };
  useFrame(() => {
    const out = (seat && chairOut.get(seat)) || 0;
    if (!ref.current) return;
    ref.current.position.set(position[0] + back.x * MEETING_CHAIR.pull * out, position[1], position[2] + back.z * MEETING_CHAIR.pull * out);
  });
  return (
    <group ref={ref} position={position}>
      <FurnitureModel file="chairDesk" position={[0, 0, 0]} rotation={rotation} />
    </group>
  );
}

// The ids the people use for the chairs of a room, if it has any: the room's id in the navigation and the chair's number.
function seatPrefix(floor, x, side) {
  return [...nav.meetingRooms, ...nav.workRooms].find((room) => room.floor === floor && room.cx === x && room.side === side)?.id ?? null;
}

// A small plate with the name of whoever works at the desk, on the edge that faces the chair.
function NamePlate({ name }) {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 64;
    const context = canvas.getContext("2d");
    context.fillStyle = "#f4efe4";
    context.fillRect(0, 0, 256, 64);
    context.fillStyle = "#1d2a32";
    context.font = "600 38px Inter, sans-serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(name, 128, 34);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    return map;
  }, [name]);
  return (
    <mesh position={[0, 0.79, -0.37]} rotation={[-0.35, Math.PI, 0]}>
      <planeGeometry args={[0.3, 0.075]} />
      <meshStandardMaterial map={texture} roughness={0.6} />
    </mesh>
  );
}

function Desk({ position, rotation = 0, name }) {
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <FurnitureModel file="desk" position={[0, 0, 0]} />
      <FurnitureModel file="computerScreen" position={[0, 0.78, -0.08]} scale={0.78} />
      {name && <NamePlate name={name} />}
      <Mug position={[0.5, 0.77, 0.12]} />
    </group>
  );
}

function Plant({ position }) {
  return <FurnitureModel file="pottedPlant" position={position} scale={1.1} />;
}

// Art on the side wall of a room, facing in.
function WallArt({ width, z, seed, east = false, height = decor.art.height }) {
  const x = (east ? 1 : -1) * (width / 2 - 0.1);
  return <Art position={[x, height, z]} rotation={[0, east ? -Math.PI / 2 : Math.PI / 2, 0]} seed={seed} />;
}

function MeetingRoom({ z, prefix, width, seed }) {
  const { tables, chairs } = meetingLayout(z);
  const sign = Math.sign(z);
  return (
    <group>
      {decor.rugs.meeting.map((rug, i) => <Rug key={i} {...rug} w={Math.min(rug.w, width - 0.6)} z={z + rug.z} />)}
      {tables.map((table) => <FurnitureModel key={table.x} file="tableRound" position={[table.x, 0, table.z]} scale={MEETING_TABLE.scale} />)}
      {tables.map((table, i) => <Cups key={i} x={table.x} z={table.z} top={0.59} seed={seed + i} spread={0.38} />)}
      {chairs.map((chair, index) => <SeatChair key={index} seat={prefix ? `${prefix}.${index}` : null} position={[chair.x, 0, chair.z]} rotation={chair.rotation} />)}
      <Art position={[0, 1.55, z + sign * 2.45]} rotation={[0, z > 0 ? Math.PI : 0, 0]} seed={seed} size={[1.5, 0.95]} />
      <WallArt width={width} z={z} seed={seed + 1} />
      <Flipchart position={[meetingDecor(width, z).flipchart.x, 0, meetingDecor(width, z).flipchart.z]} rotation={-Math.PI / 2} />
    </group>
  );
}

function Lounge({ z, width, seed }) {
  const toward = Math.sign(z);
  const { back, plants, lamp, seasonal } = loungeDecor(width, z);
  return (
    <group>
      {decor.rugs.lounge.map((rug, i) => <Rug key={i} {...rug} w={Math.min(rug.w, width - 0.6)} z={back - toward * 1.2} />)}
      <FurnitureModel file="loungeSofa" position={[0, 0, back]} rotation={toward > 0 ? 0 : Math.PI} scale={1.12} />
      <FurnitureModel file="tableRound" position={[0, 0, back - toward * 1.85]} scale={0.72} />
      <Cups x={0} z={back - toward * 1.85} top={0.52} count={2} spread={0.3} seed={seed} />
      {plants.map((p) => <Plant key={p.x} position={[p.x, 0, p.z]} />)}
      {lamp && <FloorLamp position={[lamp.x, 0, lamp.z]} />}
      <Seasonal position={[seasonal.x, 0, seasonal.z]} seed={seed} />
      <WallArt width={width} z={z} seed={seed} />
      <WallArt width={width} z={z} seed={seed + 2} east />
    </group>
  );
}

function Storage({ z }) {
  return (
    <group>
      {[-1.15, 0, 1.15].map((x) => (
        <FurnitureModel key={x} file="bookcaseOpen" position={[x, 0, z + (z > 0 ? 1.55 : -1.55)]} rotation={z > 0 ? Math.PI : 0} scale={0.92} />
      ))}
    </group>
  );
}

// The reception in the middle of the lobby: a wide counter facing the entrance, with the clerk behind it.
export function ReceptionDesk() {
  const { counter, clerk, z, plantsX } = RECEPTION;
  return (
    <group position={[0, CARPET_TOP, 0]}>
      <Box size={[counter.width - 0.2, 1.02, counter.depth - 0.15]} position={[0, 0.51, z]} color="#a98763" />
      <Box size={[counter.width, 0.06, counter.depth]} position={[0, 1.05, z]} color="#e9e4da" />
      <FurnitureModel file="computerScreen" position={[-0.6, 1.08, z + 0.1]} rotation={Math.PI} scale={0.7} />
      <Box size={[0.9, 0.04, 0.5]} position={[0.7, 1.1, z + 0.05]} color="#2b3a42" />
      <Person id="clerk" modelFile={peopleConfig.model} scale={peopleConfig.scale} config={{ from: [clerk.x, 0, clerk.z], rotation: Math.PI, action: "idle", accent: "#2f5b6e" }} ><Bubble id="clerk" height={2.15} /></Person>
      <Plant position={[-plantsX, 0, z]} />
      <Plant position={[plantsX, 0, z]} />
      <Seasonal position={[plantsX + 1.1, 0, z]} seed={3} />
    </group>
  );
}

// Waiting places in a large open hall: two sofas facing a table in a wide room, one in a narrow one. The row
// stays toward the facade, so the way from the door to the corridor is free.
function Seating({ z, width, bias }) {
  const plan = seatingPlan(z, width, bias);
  return (
    <group>
      {plan.sofas.map((p, i) => <FurnitureModel key={i} file="loungeSofa" position={[p.x, 0, p.z]} rotation={plan.toward > 0 ? 0 : Math.PI} scale={SOFA.scale} />)}
      <FurnitureModel file="tableRound" position={[plan.table.x, 0, plan.table.z]} scale={TABLE.scale} />
      {plan.plants.map((p, i) => <Plant key={i} position={[p.x, 0, p.z]} />)}
    </group>
  );
}

function Kitchen({ z, width, seed }) {
  const back = z + (z > 0 ? 1.65 : -1.65);
  return (
    <group>
      <Mug position={[0.35, 0.94, back]} />
      <Mug position={[0.6, 0.94, back + 0.05]} />
      <Cups x={0} z={z - Math.sign(z) * 0.45} top={0.62} count={2} spread={0.3} seed={seed} />
      <WallArt width={width} z={z} seed={seed} />
      <Box size={[2.8, 0.92, 0.62]} position={[0, 0.48, back]} color="#78858a" />
      <FurnitureModel file="kitchenCoffeeMachine" position={[-0.65, 0.92, back]} rotation={z > 0 ? Math.PI : 0} scale={0.8} />
      <FurnitureModel file="trashcan" position={[1.25, 0, back]} scale={0.8} />
      <FurnitureModel file="tableRound" position={[0, 0, z - Math.sign(z) * 0.45]} scale={0.8} />
      <Chair position={[-0.8, 0, z - Math.sign(z) * 0.45]} rotation={-Math.PI / 2} />
      <Chair position={[0.8, 0, z - Math.sign(z) * 0.45]} rotation={Math.PI / 2} />
    </group>
  );
}

function WorkRoom({ z, prefix, names = [], width, seed }) {
  const { desks, chairs } = workLayout(z);
  const sign = Math.sign(z);
  return (
    <group>
      {decor.rugs.work.map((rug, i) => <Rug key={i} {...rug} w={Math.min(rug.w, width - 0.6)} z={z + sign * 0.3} />)}
      <FloorLamp position={[workDecor(width, z).lamp.x, 0, workDecor(width, z).lamp.z]} />
      <WallArt width={width} z={z} seed={seed} />
      {desks.map((desk, index) => <Desk key={desk.x} position={[desk.x, 0, desk.z]} rotation={desk.rotation} name={names[index]} />)}
      {chairs.map((chair, index) => <SeatChair key={index} seat={prefix ? `${prefix}.${index}` : null} position={[chair.x, 0, chair.z]} rotation={chair.rotation} />)}
    </group>
  );
}

// A WC: three stalls against the facade-side wall, each with its own partitions, and washbasins with mirrors on the
// side wall by the door. The toilets face the corridor.
function Wc({ z }) {
  const toward = Math.sign(z);
  const back = z + toward * 2.35;
  const facing = toward > 0 ? 0 : Math.PI;
  return (
    <group>
      {[-1.2, 0, 1.2].map((x) => <FurnitureModel key={x} file="toilet" position={[x, 0, back - toward * 0.1]} rotation={facing} scale={0.75} />)}
      {[-1.8, -0.6, 0.6, 1.8].map((x) => (
        <Box key={x} size={[0.05, 1.9, 1.35]} position={[x, 0.95, back - toward * 0.55]} color="#d8d2c8" />
      ))}
      {[1.0, 1.9].map((d) => (
        <group key={d}>
          <FurnitureModel file="bathroomSink" position={[-1.7, 0, z - toward * d]} rotation={-Math.PI / 2} scale={0.8} />
          <FurnitureModel file="bathroomMirror" position={[-1.96, 1.1, z - toward * d]} rotation={-Math.PI / 2} scale={0.8} />
        </group>
      ))}
    </group>
  );
}

export function RoomInterior({ room, floor = 0, x, side, width = 4 }) {
  const z = side * 4.05;
  const prefix = seatPrefix(floor, x, side);
  const seed = Math.abs(Math.round(floor * 7 + (side > 0 ? 3 : 5) + x * 3)) + 1;
  const layouts = {
    meeting: <MeetingRoom z={z} prefix={prefix} width={width} seed={seed} />,
    lobby: <Seating z={z} width={width} bias={Math.sign(x)} />,
    lounge: <Lounge z={z} width={width} seed={seed} />,
    storage: <Storage z={z} />,
    kitchen: <Kitchen z={z} width={width} seed={seed} />,
    service: <Wc z={z} />,
    work: <WorkRoom z={z} prefix={prefix} names={nav.workstations[`${floor}.${room.name}`]} width={width} seed={seed} />,
  };
  return <group position={[x, CARPET_TOP, 0]}>{layouts[room.type] ?? layouts.work}</group>;
}

[
  "bookcaseOpen", "chairDesk", "computerScreen", "desk", "kitchenCoffeeMachine",
  "loungeSofa", "pottedPlant", "tableRound", "trashcan", "toilet", "bathroomSink", "bathroomMirror", "cardboardBoxClosed",
].forEach((file) => useGLTF.preload(`${import.meta.env.BASE_URL}models/building/kenney/${file}.glb`));
