// The cars: sizes and colours from config/cars.json, and where the door is on the side of a car.
import cars from "./config/cars.json";
import * as THREE from "three";

export const carModels = cars.models;
export const getCarModel = (id) => cars.models.find((model) => model.id === id) ?? cars.models[0];

// The driver's door: its front edge is the hinge.
export function doorLayout(model) {
  const front = model.doorLength / 2;
  return { front, rear: -front, hinge: front };
}

// The same car in another colour: the lighter accent is made from it.
export function recolored(model, color) {
  if (!color) return model;
  return { ...model, color, accent: "#" + new THREE.Color(color).lerp(new THREE.Color("#ffffff"), 0.22).getHexString() };
}

// Where a person stands to get into or out of the car: beside it, just behind the door, outside the way the open
// door swings. The numbers are in the car's own frame: x out from the side the door is on, z along the car, positive forward.
export function doorStand(model, gap) {
  return { out: model.width / 2 + gap, along: -(model.doorLength / 2 + gap) };
}
