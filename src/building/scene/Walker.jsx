import { Html, useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { clone as cloneSkeleton } from "three/examples/jsm/utils/SkeletonUtils.js";
import useStore from "../../store";
import { createArms } from "../../world/armPose";
import { createSitter } from "../../world/sitPose";
import { stateAt } from "../brain/itinerary";
import { chairOut, positions, vehicleHolds } from "../brain/registry";
import { people, storyTime } from "../brain/story";
import time from "../config/time.json";
import { timeStore } from "../world/timeStore";
import peopleConfig from "../config/people.json";
import { crowd } from "./People";
import "./Bubble.css";

// Where the hands rest in front of the person, by what they sit at, measured from the feet.
const HANDS = {
  desk: { height: 0.8, reach: 0.5, spread: 0.19, tilt: 0.3, type: true },
  table: { height: 0.78, reach: 0.5, spread: 0.24, tilt: 0.08, type: false },
  lap: { height: 0.62, reach: 0.3, spread: 0.2, tilt: 0, type: false },
};
const STEP_PACE = 1.25;
const TURN_RATE = 5;

const turnToward = (current, target, maxStep) => {
  const difference = Math.atan2(Math.sin(target - current), Math.cos(target - current));
  return current + Math.max(-maxStep, Math.min(maxStep, difference));
};

export function Bubble({ id, height = 2.15 }) {
  const text = useStore((s) => s.speaking[id]);
  const on = useStore((s) => s.bubbles);
  if (!on || !text) return null;
  return (
    <Html position={[0, height, 0]} center zIndexRange={[5, 0]} style={{ pointerEvents: "none" }}>
      <div className="bubble">{text}</div>
    </Html>
  );
}

// One person who lives by a timeline: walks, rides the lift, sits down, stands up and goes home.
function Walker({ person }) {
  const group = useRef();
  const heading = useRef(0);
  const placed = useRef(false);
  const usedSeat = useRef(null);
  const { scene, animations } = useGLTF(`${import.meta.env.BASE_URL}models/${peopleConfig.model}.glb`);
  const model = useMemo(() => {
    const clone = cloneSkeleton(scene);
    clone.traverse((child) => {
      if (!child.isMesh) return;
      child.castShadow = true;
      child.receiveShadow = true;
      child.material = child.material.clone();
      if (["Purple", "LightBlue", "White"].includes(child.material.name)) child.material.color.set(person.accent);
    });
    return clone;
  }, [person.accent, scene]);
  const sitter = useMemo(() => createSitter(model), [model]);
  const arms = useMemo(() => createArms(model), [model]);
  const hands = useMemo(() => ({ L: new THREE.Vector3(), R: new THREE.Vector3() }), []);
  const mixer = useMemo(() => new THREE.AnimationMixer(model), [model]);
  const actions = useMemo(() => {
    const find = (name) => animations.find((clip) => clip.name.toLowerCase().includes(name));
    const pick = (name) => { const clip = find(name); return clip ? mixer.clipAction(clip) : null; };
    return { walk: pick("walk"), idle: pick("idle") };
  }, [animations, mixer]);

  useEffect(() => {
    actions.walk?.reset().play();
    actions.idle?.reset().play();
    actions.walk?.setEffectiveWeight(0);
    actions.idle?.setEffectiveWeight(1);
    return () => mixer.stopAllAction();
  }, [actions, mixer]);

  useFrame(({ clock }, delta) => {
    const body = group.current;
    if (!body) return;
    // The people keep the pace of the clock: faster when it is sped up, still when it is paused.
    const pace = timeStore.paused ? 0 : timeStore.speed;
    const step = Math.min(delta, 0.05) * Math.min(pace, time.maxMotion);
    const state = stateAt(person.timeline, storyTime() - (vehicleHolds.get(`${person.id}-car`) ?? vehicleHolds.get(`${person.id}-bus`) ?? 0));
    body.visible = !state.hidden;
    if (state.hidden) {
      crowd.delete(body);
      positions.delete(person.id);
      if (usedSeat.current) chairOut.delete(usedSeat.current);
      placed.current = false;
      return;
    }
    crowd.add(body);
    if (state.leg.kind === "sit" && state.leg.chair) {
      usedSeat.current = state.leg.seatId;
      chairOut.set(state.leg.seatId, state.chairOut);
    } else if (usedSeat.current) {
      chairOut.delete(usedSeat.current);
      usedSeat.current = null;
    }

    arms.restore();
    sitter.restore();
    body.position.set(...state.position);
    if (!placed.current) { heading.current = state.heading; placed.current = true; }
    heading.current = turnToward(heading.current, state.heading, TURN_RATE * step);
    body.rotation.y = heading.current;

    const walking = state.mode === "walk" ? 1 : 0;
    const blend = Math.min(1, step * 8);
    const { walk, idle } = actions;
    if (walk && idle) {
      walk.setEffectiveWeight(walk.getEffectiveWeight() + (walking - walk.getEffectiveWeight()) * blend);
      idle.setEffectiveWeight(idle.getEffectiveWeight() + (1 - walking - idle.getEffectiveWeight()) * blend);
      walk.timeScale = (person.speed ?? 1.3) / STEP_PACE;
    }
    mixer.update(step);

    body.updateWorldMatrix(true, true);
    if (state.sit > 0.001) {
      const forward = new THREE.Vector3(Math.sin(heading.current), 0, Math.cos(heading.current));
      const ground = body.getWorldPosition(new THREE.Vector3()).y;
      sitter.apply(state.sit, ground + state.leg.hip, forward);
      // The hands go where hands go in that seat: typing on a desk, resting on a table, in the lap on a sofa.
      const rest = HANDS[state.leg.hands] ?? HANDS.lap;
      const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();
      const t = clock.elapsedTime;
      const burst = rest.type ? Math.max(0, Math.sin(t * 0.9 + person.delay) + 0.35) / 1.35 : 0;
      for (const [side, sign] of [["L", -1], ["R", 1]]) {
        const tap = rest.type ? Math.abs(Math.sin(t * (side === "L" ? 11 : 9.3))) * 0.02 * burst : 0;
        hands[side].set(body.position.x, 0, body.position.z);
        hands[side].copy(body.getWorldPosition(new THREE.Vector3()));
        hands[side].addScaledVector(forward, rest.reach).addScaledVector(right, sign * rest.spread);
        hands[side].y = ground + rest.height - tap;
      }
      arms.apply(state.sit, hands, forward, rest.tilt);
    }
    const world = body.getWorldPosition(new THREE.Vector3());
    positions.set(person.id, { x: world.x, y: world.y, z: world.z, sitting: state.sit > 0.5 });
  });

  return (
    <group ref={group} visible={false} scale={peopleConfig.scale}>
      <primitive object={model} />
      <Bubble id={person.id} height={2.15} />
    </group>
  );
}

export function Walkers() {
  return people.map((person) => <Walker key={person.id} person={person} />);
}
