import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { positions } from "../brain/registry";
import surroundings from "../config/surroundings.json";
import { CarModel } from "./Car";

const { road, traffic, tops, crosswalkX, extent } = surroundings;
const LIMIT = extent.x - 4;

// Cars drive along their lanes, keep their distance and stop for anyone on the crossing.
function walkerOnCrossing() {
  for (const p of positions.values()) {
    if (p.z < road.z[1] + 0.5 && p.z > road.z[0] - 0.5 && Math.abs(p.x - crosswalkX) < 2.4) return true;
  }
  return false;
}

export default function Traffic() {
  const refs = useRef([]);
  const cars = useMemo(() => Array.from({ length: traffic.cars }, (_, i) => {
    const east = i % 2 === 0;
    return { east, lane: road.lanes[east ? 0 : 1], x: (east ? -1 : 1) * (LIMIT - ((i >> 1) * 38 + 10 + (i * 7) % 11)), speed: traffic.speed, model: surroundings.cars.models[i % surroundings.cars.models.length] };
  }), []);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const stopped = walkerOnCrossing();
    cars.forEach((car, i) => {
      const dir = car.east ? 1 : -1;
      // The car in front in the same lane, and the crossing ahead.
      let gap = Infinity;
      for (const other of cars) if (other !== car && other.east === car.east) gap = Math.min(gap, ((other.x - car.x) * dir + 2 * LIMIT) % (2 * LIMIT));
      const toCrossing = (crosswalkX - car.x) * dir;
      let target = traffic.speed;
      if (gap < traffic.gap) target = Math.max(0, traffic.speed * (gap - 5) / (traffic.gap - 5));
      if (stopped && toCrossing > 1.6 && toCrossing < 9) target = Math.min(target, Math.max(0, (toCrossing - 2.6) * 1.2));
      car.speed += (target - car.speed) * Math.min(1, dt * 2.5);
      car.x += dir * car.speed * dt;
      if (car.x * dir > LIMIT) car.x = -dir * LIMIT;
      const group = refs.current[i];
      if (group) {
        group.position.set(car.x, tops.road, car.lane);
        group.rotation.y = car.east ? Math.PI / 2 : -Math.PI / 2;
      }
    });
  });

  return cars.map((car, i) => (
    <group key={i} ref={(el) => { refs.current[i] = el; }}>
      <CarModel model={car.model} />
    </group>
  ));
}
