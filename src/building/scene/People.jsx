import { useAnimations, useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { clone as cloneSkeleton } from "three/examples/jsm/utils/SkeletonUtils.js";
import peopleConfig from "../config/people.json";

export function Person({ modelFile, scale, config }) {
  const group = useRef();
  const { scene, animations } = useGLTF(`${import.meta.env.BASE_URL}models/${modelFile}.glb`);
  const model = useMemo(() => {
    const clone = cloneSkeleton(scene);
    clone.traverse((child) => {
      if (!child.isMesh) return;
      child.castShadow = true;
      child.receiveShadow = true;
      child.material = child.material.clone();
      if (["Purple", "LightBlue", "White"].includes(child.material.name)) {
        child.material.color.set(config.accent);
      }
    });
    return clone;
  }, [config.accent, scene]);
  const { actions } = useAnimations(animations, group);
  const start = useMemo(() => new THREE.Vector3(...config.from), [config.from]);
  const end = useMemo(() => config.to ? new THREE.Vector3(...config.to) : null, [config.to]);

  useEffect(() => {
    const wanted = config.action.toLowerCase();
    const clip = Object.entries(actions).find(([name]) => name.toLowerCase().includes(wanted))?.[1]
      ?? Object.values(actions)[0];
    clip?.reset().fadeIn(0.25).play();
    return () => clip?.fadeOut(0.2);
  }, [actions, config.action]);

  useFrame(({ clock }) => {
    if (!group.current || !end) return;
    const loop = ((clock.elapsedTime / config.duration) + config.offset) % 2;
    const forward = loop <= 1;
    const progress = forward ? loop : 2 - loop;
    group.current.position.lerpVectors(start, end, progress);
    const dx = forward ? end.x - start.x : start.x - end.x;
    const dz = forward ? end.z - start.z : start.z - end.z;
    group.current.rotation.y = Math.atan2(dx, dz);
  });

  return (
    <group ref={group} position={config.from} rotation={[0, config.rotation ?? 0, 0]} scale={scale}>
      <primitive object={model} />
    </group>
  );
}

export function PeopleOutside() {
  return (
    <group>
      {peopleConfig.people.map((person, index) => (
        <Person key={index} modelFile={peopleConfig.model} scale={peopleConfig.scale} config={person} />
      ))}
    </group>
  );
}

useGLTF.preload(`${import.meta.env.BASE_URL}models/${peopleConfig.model}.glb`);
