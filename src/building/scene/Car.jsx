import { useGLTF } from "@react-three/drei";
import { useMemo } from "react";
import surroundings from "../config/surroundings.json";

const { cars } = surroundings;

// A car from the Kenney car kit; its nose points toward +z and the ground is at its feet.
export function CarModel({ model = cars.models[0] }) {
  const { scene } = useGLTF(`${import.meta.env.BASE_URL}${cars.dir}${model}.glb`);
  const copy = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    return clone;
  }, [scene]);
  return <primitive object={copy} scale={cars.scale} />;
}

export function ParkedCar({ x, z, top, turn, model }) {
  return (
    <group position={[x, top, z]} rotation={[0, turn, 0]}>
      <CarModel model={model} />
    </group>
  );
}

cars.models.forEach((model) => useGLTF.preload(`${import.meta.env.BASE_URL}${cars.dir}${model}.glb`));
