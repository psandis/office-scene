import { useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";

// Makes everything inside see-through and without shadows while `level` is below 1, and puts it back as it was when
// the level is 1. Each mesh gets a material of its own while dimmed, so shared materials stay untouched.
const REFRESH_SECONDS = 0.4;

function dim(mesh, level) {
  if (!mesh.userData.dim) {
    const original = mesh.material;
    const materials = Array.isArray(original) ? original : [original];
    mesh.userData.dim = {
      original,
      copies: materials.map((m) => m.clone()),
      opacity: materials.map((m) => m.opacity),
      transparent: materials.map((m) => m.transparent),
      depthWrite: materials.map((m) => m.depthWrite),
      castShadow: mesh.castShadow,
      receiveShadow: mesh.receiveShadow,
    };
    const state = mesh.userData.dim;
    mesh.material = Array.isArray(original) ? state.copies : state.copies[0];
  }
  const state = mesh.userData.dim;
  state.copies.forEach((material, i) => {
    material.transparent = true;
    material.opacity = state.opacity[i] * level;
    material.depthWrite = false;
  });
  mesh.castShadow = false;
  mesh.receiveShadow = false;
}

function restore(mesh) {
  const state = mesh.userData.dim;
  if (!state) return;
  mesh.material = state.original;
  mesh.castShadow = state.castShadow;
  mesh.receiveShadow = state.receiveShadow;
  state.copies.forEach((material) => material.dispose());
  delete mesh.userData.dim;
}

export function Dim({ level = 1, children }) {
  const group = useRef();
  const since = useRef(0);
  const dimmed = level < 1;

  useEffect(() => {
    const root = group.current;
    if (!root) return undefined;
    if (!dimmed) root.traverse((child) => child.isMesh && restore(child));
    since.current = REFRESH_SECONDS;
    return () => root.traverse((child) => child.isMesh && restore(child));
  }, [dimmed, level]);

  // Models that load late are dimmed when they arrive.
  useFrame((_, delta) => {
    if (!dimmed || !group.current) return;
    since.current += delta;
    if (since.current < REFRESH_SECONDS) return;
    since.current = 0;
    group.current.traverse((child) => child.isMesh && dim(child, level));
  });

  return <group ref={group}>{children}</group>;
}
