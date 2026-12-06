import { useGLTF } from "@react-three/drei";
import { useMemo } from "react";
import { Box } from "./Primitives";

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

export function RoomInterior({ room, x, side }) {
  const z = side * 4.05;
  const layouts = {
    meeting: <MeetingRoom z={z} />,
    lounge: <Lounge z={z} />,
    storage: <Storage z={z} />,
    kitchen: <Kitchen z={z} />,
    service: null,
    work: <WorkRoom z={z} />,
  };
  return <group position={[x, CARPET_TOP, 0]}>{layouts[room.type] ?? layouts.work}</group>;
}

[
  "bookcaseOpen", "chairDesk", "computerScreen", "desk", "kitchenCoffeeMachine",
  "loungeSofa", "pottedPlant", "tableRound", "trashcan",
].forEach((file) => useGLTF.preload(`${import.meta.env.BASE_URL}models/building/kenney/${file}.glb`));
