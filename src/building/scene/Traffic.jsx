import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { positions, vehiclePositions } from "../brain/registry";
import { seeded } from "../brain/random";
import surroundings from "../config/surroundings.json";
import { blocked, blockedByVehicles } from "../brain/safety";
import time from "../config/time.json";
import { timeStore } from "../world/timeStore";
import { carsOut, clockJumped } from "../trafficDensity";
import { startPositions } from "../trafficLayout";
import { CarModel } from "./Car";

const { road, traffic, tops, extent } = surroundings;
const LIMIT = extent.x - 4;
const LANE_LENGTH = 2 * LIMIT;

// Cars drive along their lanes, keep their distance and stop for people and other cars. How many are out depends on
// the hour; they come onto the map one at a time, some seconds apart, and at the start they are spread along the lanes.
export default function Traffic() {
  const refs = useRef([]);
  const lights = useRef([]);
  const spawn = useRef([0, 0]);
  const lastHour = useRef(timeStore.hour);
  const random = useMemo(() => seeded(5), []);
  const cars = useMemo(() => {
    const startOut = carsOut(timeStore.hour, traffic.cars);
    const starts = startPositions(traffic.cars, LIMIT, random);
    return Array.from({ length: traffic.cars }, (_, i) => {
      const east = i % 2 === 0;
      const lane = east ? 0 : 1;
      const x = starts[i];
      return {
        east, lane, x, speed: traffic.speed, active: i < startOut,
        z: road.lanes[lane],
        model: surroundings.cars.models[i % surroundings.cars.models.length],
        color: surroundings.cars.colors[(i * 3) % surroundings.cars.colors.length],
      };
    });
  }, [random]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05) * Math.min(timeStore.pace, time.maxMotion);
    const wanted = carsOut(timeStore.hour, cars.length);
    spawn.current = spawn.current.map((t) => t - dt);
    // When the clock is moved by hand the street is filled again for the new hour at once: the right number of cars,
    // spread along the lanes, instead of waiting for them to come and go one at a time.
    const jumped = clockJumped(lastHour.current, timeStore.hour, traffic.jumpHours);
    lastHour.current = timeStore.hour;
    if (jumped) {
      const starts = startPositions(cars.length, LIMIT, random);
      cars.forEach((car, i) => {
        car.active = i < wanted;
        car.x = starts[i];
        car.speed = traffic.speed;
      });
    }
    cars.forEach((car, i) => {
      const dir = car.east ? 1 : -1;
      if (!car.active) {
        // A car comes onto the map only when the street wants it and no other has just come on in the same lane.
        if (i < wanted && spawn.current[car.lane] <= 0) {
          car.active = true;
          car.x = -dir * LIMIT;
          car.speed = traffic.speed;
          spawn.current[car.lane] = traffic.spawnGap * (0.7 + random() * 0.6);
        } else {
          vehiclePositions.delete(`traffic-${i}`);
          if (refs.current[i]) refs.current[i].visible = false;
          return;
        }
      }
      // The car in front in the same lane.
      let gap = Infinity;
      for (const other of cars) if (other !== car && other.active && other.east === car.east) gap = Math.min(gap, ((other.x - car.x) * dir + LANE_LENGTH) % LANE_LENGTH);
      let target = traffic.speed;
      if (gap < traffic.gap) target = Math.max(0, traffic.speed * (gap - 5) / (traffic.gap - 5));
      if (blocked(positions.values(), car.x, car.z, dir, 0) || blockedByVehicles(vehiclePositions, `traffic-${i}`, car.x, car.z, dir, 0)) target = 0;
      const braking = target < car.speed - 0.3;
      car.speed += (target - car.speed) * Math.min(1, dt * 2.5);
      car.x += dir * car.speed * dt;
      if (car.x * dir > LIMIT) {
        car.x = -dir * LIMIT;
        if (i >= wanted) car.active = false;
      }
      vehiclePositions.set(`traffic-${i}`, { x: car.x, z: car.z });
      if (lights.current[i]) {
        lights.current[i].moving = car.speed > 0.3 ? 1 : 0;
        lights.current[i].brake = braking ? 1 : 0;
      }
      const group = refs.current[i];
      if (group) {
        group.visible = car.active;
        group.position.set(car.x, tops.road, car.z);
        group.rotation.y = car.east ? Math.PI / 2 : -Math.PI / 2;
      }
    });
  });

  return cars.map((car, i) => {
    lights.current[i] ??= { moving: 1, brake: 0 };
    const ref = { get current() { return lights.current[i]; } };
    return (
      <group key={i} ref={(el) => { refs.current[i] = el; }} visible={car.active}>
        <CarModel model={car.model} color={car.color} lightsRef={ref} />
      </group>
    );
  });
}
