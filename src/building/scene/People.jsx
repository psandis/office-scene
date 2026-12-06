import { useAnimations, useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { clone as cloneSkeleton } from "three/examples/jsm/utils/SkeletonUtils.js";
import peopleConfig from "../config/people.json";

// Everyone who is walking, so that the entrance doors can open for them.
export const crowd = new Set();

// The pace at which the walking clip's steps match the ground under the feet, in metres a second at this scale.
const STEP_PACE = 1.25;
const TURN_RATE = 5;

function turnToward(current, target, maxStep) {
  const difference = Math.atan2(Math.sin(target - current), Math.cos(target - current));
  return current + Math.max(-maxStep, Math.min(maxStep, difference));
}

// Where someone is on a route walked there and back, and whether they are walking or standing at an end.
export function stateOnRoute(points, time, speed, dwell) {
  const lengths = points.slice(1).map((p, i) => p.distanceTo(points[i]));
  const total = lengths.reduce((a, b) => a + b, 0);
  const trip = total / speed;
  const period = 2 * (trip + dwell);
  const t = ((time % period) + period) % period;

  let distance;
  let forward;
  let walking = true;
  if (t < trip) { distance = t * speed; forward = true; }
  else if (t < trip + dwell) { distance = total; forward = true; walking = false; }
  else if (t < 2 * trip + dwell) { distance = total - (t - trip - dwell) * speed; forward = false; }
  else { distance = 0; forward = false; walking = false; }

  let remaining = distance;
  let segment = 0;
  while (segment < lengths.length - 1 && remaining > lengths[segment]) {
    remaining -= lengths[segment];
    segment += 1;
  }
  const from = points[segment];
  const to = points[segment + 1];
  const position = new THREE.Vector3().lerpVectors(from, to, lengths[segment] ? remaining / lengths[segment] : 0);
  const heading = forward ? Math.atan2(to.x - from.x, to.z - from.z) : Math.atan2(from.x - to.x, from.z - to.z);
  return { position, heading, walking, atFarEnd: !walking && forward };
}

export function Person({ modelFile, scale, config }) {
  const group = useRef();
  const heading = useRef(config.rotation ?? 0);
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
  const find = (name) => Object.entries(actions).find(([key]) => key.toLowerCase().includes(name))?.[1];

  useEffect(() => {
    if (route) {
      const walk = find("walk");
      const idle = find("idle");
      walk?.reset().play();
      idle?.reset().play();
      walk?.setEffectiveWeight(0);
      idle?.setEffectiveWeight(1);
      return () => { walk?.stop(); idle?.stop(); };
    }
    const wanted = config.action.toLowerCase();
    const clip = find(wanted) ?? Object.values(actions)[0];
    clip?.reset().fadeIn(0.25).play();
    return () => clip?.fadeOut(0.2);
  }, [actions, config.action, route]);

  useEffect(() => {
    if (!route) return undefined;
    const body = group.current;
    crowd.add(body);
    return () => crowd.delete(body);
  }, [route]);

  useFrame(({ clock }, delta) => {
    if (!group.current || !route) return;
    const speed = config.speed ?? 1.3;
    const state = stateOnRoute(route, clock.elapsedTime + (config.offset ?? 0) * 10, speed, config.dwell ?? 4);
    group.current.position.copy(state.position);
    // Turn smoothly; at the far end face where the person came to be, otherwise the way of walking.
    const wanted = state.atFarEnd && config.face !== undefined ? config.face : state.heading;
    heading.current = turnToward(heading.current, wanted, TURN_RATE * Math.min(delta, 0.05));
    group.current.rotation.y = heading.current;
    // Walk only while moving, with steps that match the pace.
    const walk = find("walk");
    const idle = find("idle");
    const blend = Math.min(1, delta * 8);
    const to = state.walking ? 1 : 0;
    if (walk && idle) {
      walk.setEffectiveWeight(walk.getEffectiveWeight() + (to - walk.getEffectiveWeight()) * blend);
      idle.setEffectiveWeight(idle.getEffectiveWeight() + (1 - to - idle.getEffectiveWeight()) * blend);
      walk.timeScale = speed / STEP_PACE;
    }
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
