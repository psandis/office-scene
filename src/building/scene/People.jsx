import { useAnimations, useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { clone as cloneSkeleton } from "three/examples/jsm/utils/SkeletonUtils.js";
import peopleConfig from "../config/people.json";

// Everyone who is walking, so that the entrance doors can open for them.
export const crowd = new Set();

// Where someone is on a route that is walked there and back at a steady pace.
export function positionOnRoute(points, distance) {
  const lengths = points.slice(1).map((p, i) => p.distanceTo(points[i]));
  const total = lengths.reduce((a, b) => a + b, 0);
  const lap = ((distance % (2 * total)) + 2 * total) % (2 * total);
  const forward = lap <= total;
  let remaining = forward ? lap : 2 * total - lap;
  let segment = 0;
  while (segment < lengths.length - 1 && remaining > lengths[segment]) {
    remaining -= lengths[segment];
    segment += 1;
  }
  const from = points[segment];
  const to = points[segment + 1];
  const position = new THREE.Vector3().lerpVectors(from, to, lengths[segment] ? remaining / lengths[segment] : 0);
  const heading = forward ? Math.atan2(to.x - from.x, to.z - from.z) : Math.atan2(from.x - to.x, from.z - to.z);
  return { position, heading };
}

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
  const route = useMemo(() => (config.path ? config.path.map((p) => new THREE.Vector3(...p)) : null), [config.path]);

  useEffect(() => {
    const wanted = config.action.toLowerCase();
    const clip = Object.entries(actions).find(([name]) => name.toLowerCase().includes(wanted))?.[1]
      ?? Object.values(actions)[0];
    clip?.reset().fadeIn(0.25).play();
    return () => clip?.fadeOut(0.2);
  }, [actions, config.action]);

  useEffect(() => {
    if (!route) return undefined;
    const body = group.current;
    crowd.add(body);
    return () => crowd.delete(body);
  }, [route]);

  useFrame(({ clock }) => {
    if (!group.current || !route) return;
    const distance = clock.elapsedTime * (config.speed ?? 1.3) + (config.offset ?? 0) * 10;
    const { position, heading } = positionOnRoute(route, distance);
    group.current.position.copy(position);
    group.current.rotation.y = heading;
  });

  return (
    <group ref={group} position={config.path ? config.path[0] : config.from} rotation={[0, config.rotation ?? 0, 0]} scale={scale}>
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
