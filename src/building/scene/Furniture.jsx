import { useGLTF } from "@react-three/drei";
import { useMemo } from "react";
import peopleConfig from "../config/people.json";
import { Box } from "./Primitives";
import { Person } from "./People";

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

function Desk({ position, rotation = 0 }) {
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <FurnitureModel file="desk" position={[0, 0, 0]} />
      <FurnitureModel file="computerScreen" position={[0, 0.78, -0.08]} scale={0.78} />
    </group>
  );
}

function Plant({ position }) {
  return <FurnitureModel file="pottedPlant" position={position} scale={1.1} />;
}

function MeetingRoom({ z }) {
  return (
    <group>
      <FurnitureModel file="tableRound" position={[-0.7, 0, z]} scale={0.8} />
      <FurnitureModel file="tableRound" position={[0.7, 0, z]} scale={0.8} />
      {[-0.85, 0, 0.85].flatMap((x) => [-1, 1].map((side) => (
        <Chair key={`${x}-${side}`} position={[x, 0, z + side * 0.85]} rotation={side > 0 ? 0 : Math.PI} />
      )))}
      <Chair position={[-1.65, 0, z]} rotation={Math.PI / 2} />
      <Chair position={[1.65, 0, z]} rotation={-Math.PI / 2} />
      <Box size={[1.7, 0.85, 0.07]} position={[0, 1.55, z + (z > 0 ? 2.45 : -2.45)]} color="#ecf1f0" />
    </group>
  );
}

function Lounge({ z }) {
  return (
    <group>
      <FurnitureModel file="loungeSofa" position={[0, 0, z]} rotation={z > 0 ? 0 : Math.PI} scale={1.12} />
      <FurnitureModel file="tableRound" position={[0, 0, z + (z > 0 ? -1.35 : 1.35)]} scale={0.72} />
      <Plant position={[1.3, 0, z + (z > 0 ? -1.75 : 1.75)]} />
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
  return (
    <group position={[0, CARPET_TOP, 0]}>
      <Box size={[3.6, 1.02, 0.8]} position={[0, 0.51, -4.1]} color="#a98763" />
      <Box size={[3.8, 0.06, 0.95]} position={[0, 1.05, -4.1]} color="#e9e4da" />
      <FurnitureModel file="computerScreen" position={[-0.6, 1.08, -4.0]} rotation={0} scale={0.7} />
      <Box size={[0.9, 0.04, 0.5]} position={[0.7, 1.1, -4.05]} color="#2b3a42" />
      <Person modelFile={peopleConfig.model} scale={peopleConfig.scale} config={{ from: [0, 0, -3.35], rotation: Math.PI, action: "idle", accent: "#2f5b6e" }} />
      <Plant position={[-2.4, 0, -4.1]} />
      <Plant position={[2.4, 0, -4.1]} />
    </group>
  );
}

// Waiting places in a large open hall: two sofas facing a table in a wide room, one in a narrow one. The row
// stays toward the facade, so the way from the door to the corridor is free.
function Seating({ z, width }) {
  const toward = Math.sign(z);
  const wide = width >= 6;
  const row = z + toward * 1.5;
  const offsets = wide ? [-width / 4, width / 4] : [0];
  return (
    <group>
      {offsets.map((x) => <FurnitureModel key={x} file="loungeSofa" position={[x, 0, row]} rotation={toward > 0 ? 0 : Math.PI} scale={1.1} />)}
      <FurnitureModel file="tableRound" position={[0, 0, row - toward * 1.5]} scale={0.6} />
      <Plant position={[-width / 2 + 0.5, 0, row + toward * 0.6]} />
      {wide && <Plant position={[width / 2 - 0.5, 0, row + toward * 0.6]} />}
    </group>
  );
}

function Kitchen({ z }) {
  const back = z + (z > 0 ? 1.65 : -1.65);
  return (
    <group>
      <Box size={[2.8, 0.92, 0.62]} position={[0, 0.48, back]} color="#78858a" />
      <FurnitureModel file="kitchenCoffeeMachine" position={[-0.65, 0.92, back]} rotation={z > 0 ? Math.PI : 0} scale={0.8} />
      <FurnitureModel file="trashcan" position={[1.25, 0, back]} scale={0.8} />
      <FurnitureModel file="tableRound" position={[0, 0, z - Math.sign(z) * 0.45]} scale={0.8} />
      <Chair position={[-0.8, 0, z - Math.sign(z) * 0.45]} rotation={Math.PI / 2} />
      <Chair position={[0.8, 0, z - Math.sign(z) * 0.45]} rotation={-Math.PI / 2} />
    </group>
  );
}

function WorkRoom({ z }) {
  const facing = z > 0 ? 0 : Math.PI;
  return (
    <group>
      <Desk position={[-0.85, 0, z - Math.sign(z) * 0.7]} rotation={facing} />
      <Desk position={[0.85, 0, z + Math.sign(z) * 0.8]} rotation={facing + Math.PI} />
      <Chair position={[-0.85, 0, z - Math.sign(z) * 1.35]} rotation={facing + Math.PI} />
      <Chair position={[0.85, 0, z + Math.sign(z) * 1.45]} rotation={facing} />
    </group>
  );
}

// Toilets against the far wall and washbasins along the side wall; far is the facade side of the room.
function Wc({ z }) {
  const toward = Math.sign(z);
  const back = z + toward * 2.35;
  return (
    <group>
      {[-0.9, 0.2].map((x) => <FurnitureModel key={x} file="toilet" position={[x, 0, back]} rotation={toward > 0 ? 0 : Math.PI} scale={0.75} />)}
      {[-0.6, 0.55].map((dz) => (
        <group key={dz}>
          <FurnitureModel file="bathroomSink" position={[-1.6, 0, z - toward * (0.7 + dz)]} rotation={-Math.PI / 2} scale={0.8} />
          <FurnitureModel file="bathroomMirror" position={[-1.9, 1.1, z - toward * (0.7 + dz)]} rotation={-Math.PI / 2} scale={0.8} />
        </group>
      ))}
    </group>
  );
}

export function RoomInterior({ room, x, side, width = 4 }) {
  const z = side * 4.05;
  const layouts = {
    meeting: <MeetingRoom z={z} />,
    lobby: <Seating z={z} width={width} />,
    lounge: <Lounge z={z} />,
    storage: <Storage z={z} />,
    kitchen: <Kitchen z={z} />,
    service: <Wc z={z} />,
    work: <WorkRoom z={z} />,
  };
  return <group position={[x, CARPET_TOP, 0]}>{layouts[room.type] ?? layouts.work}</group>;
}

[
  "bookcaseOpen", "chairDesk", "computerScreen", "desk", "kitchenCoffeeMachine",
  "loungeSofa", "pottedPlant", "tableRound", "trashcan", "toilet", "bathroomSink", "bathroomMirror", "cardboardBoxClosed",
].forEach((file) => useGLTF.preload(`${import.meta.env.BASE_URL}models/building/kenney/${file}.glb`));
