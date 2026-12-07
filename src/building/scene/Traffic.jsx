import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { positions, vehiclePositions } from "../brain/registry";
import surroundings from "../config/surroundings.json";
import { blocked, blockedByVehicles } from "../brain/safety";
import time from "../config/time.json";
import { timeStore } from "../world/timeStore";
import { carsOut } from "../trafficDensity";
import { CarModel } from "./Car";

const { road, traffic, tops, crosswalkX, extent } = surroundings;
const LIMIT = extent.x - 4;

export default function Traffic() {
  const refs = useRef([]);
  const cars = useMemo(() => Array.from({ length: traffic.cars }, (_, i) => {
    const east = i % 2 === 0;
    return { east, lane: road.lanes[east ? 0 : 1], x: (east ? -1 : 1) * (LIMIT - ((i >> 1) * 22 + 10 + (i * 7) % 11)), speed: traffic.speed, active: true, model: surroundings.cars.models[i % surroundings.cars.models.length], color: surroundings.cars.colors[(i * 3) % surroundings.cars.colors.length] };
  }), []);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05) * Math.min(timeStore.pace, time.maxMotion);
    // How many cars are out at this hour: the others finish their way across and stay away until it is busy again.
    const wanted = carsOut(timeStore.hour, cars.length);
    cars.forEach((car, i) => {
      const dir = car.east ? 1 : -1;
      if (!car.active) {
        if (i < wanted) {
          car.active = true;
          car.x = -dir * LIMIT;
          car.speed = traffic.speed;
        } else {
          vehiclePositions.delete(`traffic-${i}`);
          if (refs.current[i]) refs.current[i].visible = false;
          return;
        }
      }
      // The car in front in the same lane, and the crossing ahead.
      let gap = Infinity;
      for (const other of cars) if (other !== car && other.east === car.east) gap = Math.min(gap, ((other.x - car.x) * dir + 2 * LIMIT) % (2 * LIMIT));
      let target = traffic.speed;
      if (gap < traffic.gap) target = Math.max(0, traffic.speed * (gap - 5) / (traffic.gap - 5));
      if (blocked(positions.values(), car.x, car.lane, dir, 0) || blockedByVehicles(vehiclePositions, `traffic-${i}`, car.x, car.lane, dir, 0)) target = 0;
      car.speed += (target - car.speed) * Math.min(1, dt * 2.5);
      car.x += dir * car.speed * dt;
      if (car.x * dir > LIMIT) {
        car.x = -dir * LIMIT;
        if (i >= wanted) car.active = false;
      }
      vehiclePositions.set(`traffic-${i}`, { x: car.x, z: car.lane });
      const group = refs.current[i];
      if (group) {
        group.visible = car.active;
        group.position.set(car.x, tops.road, car.lane);
        group.rotation.y = car.east ? Math.PI / 2 : -Math.PI / 2;
      }
    });
  });

  return cars.map((car, i) => (
    <group key={i} ref={(el) => { refs.current[i] = el; }}>
      <CarModel model={car.model} color={car.color} />
    </group>
  ));
}
