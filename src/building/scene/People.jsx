import { useAnimations, useGLTF } from "@react-three/drei";
import { useEffect, useMemo, useRef } from "react";
import { clone as cloneSkeleton } from "three/examples/jsm/utils/SkeletonUtils.js";
import useStore from "../../store";
import peopleConfig from "../config/people.json";

// Everyone who is walking, so that the entrance doors can open for them.
export const crowd = new Set();

// A person who stays where they are with one animation: those standing about outside, and the clerk.
export function Person({ id, modelFile, scale, config, children }) {
  // Someone who is speaking waves, so that the person at the desk is seen to be alive.
  const talking = useStore((s) => (id ? Boolean(s.speaking[id]) : false));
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

  useEffect(() => {
    const wanted = (talking ? "wave" : config.action).toLowerCase();
    const clip = Object.entries(actions).find(([key]) => key.toLowerCase().includes(wanted))?.[1] ?? Object.values(actions)[0];
    clip?.reset().fadeIn(0.25).play();
    return () => clip?.fadeOut(0.2);
  }, [actions, config.action, talking]);

  return (
    <group ref={group} position={config.from} rotation={[0, config.rotation ?? 0, 0]} scale={scale}>
      <primitive object={model} />
      {children}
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
