import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { stateAt } from "../brain/itinerary";
import { positions, vehicleHolds, vehiclePositions } from "../brain/registry";
import { blocked, blockedByVehicles, laneBusy } from "../brain/safety";
import { storyTime, vehicles } from "../brain/story";
import { timeStore } from "../world/timeStore";
import { BusModel } from "./Bus";
import surroundings from "../config/surroundings.json";
import { CarModel } from "./Car";

const TURN_RATE = 2.2;
const turnToward = (current, target, maxStep) => {
  const difference = Math.atan2(Math.sin(target - current), Math.cos(target - current));
  return current + Math.max(-maxStep, Math.min(maxStep, difference));
};

// The cars of the people who come and go by car, driven by the timelines of their days.
function Vehicle({ vehicle }) {
  const group = useRef();
  const heading = useRef(null);
  // How long the car has stood still for someone; its day is that much later.
  const held = useRef(0);
  const last = useRef(null);
  // How far the owner's door is to be open: 1 while the owner stands by the car, 0 otherwise.
  const openRef = useRef(0);
  const lightsRef = useRef({ moving: 0, brake: 0, signal: 0 });
  const lastSpeed = useRef(0);
  useFrame(({ clock }, delta) => {
    const car = group.current;
    if (!car) return;
    const step = Math.min(delta, 0.05);
    let state = stateAt(vehicle.timeline, storyTime() - held.current);
    // Pulling out into the lane, the car waits at the edge, with its signal on, until there is room.
    if (!state.hidden && state.leg.gear && laneBusy(vehiclePositions, vehicle.id, state.position[0], state.position[2])) {
      held.current = Math.min(surroundings.vehicles.maxHold, held.current + (timeStore.paused ? 0 : step * timeStore.speed));
      vehicleHolds.set(vehicle.id, held.current);
      state = stateAt(vehicle.timeline, storyTime() - held.current);
    }
    // Look where the car is going; if someone is close or in the way it stands still.
    if (!state.hidden && last.current) {
      const dx = state.position[0] - last.current[0];
      const dz = state.position[2] - last.current[2];
      const length = Math.hypot(dx, dz);
      const ahead = [dx / length, dz / length];
      if (length > 1e-4 && (blocked(positions.values(), state.position[0], state.position[2], ahead[0], ahead[1]) || blockedByVehicles(vehiclePositions, vehicle.id, state.position[0], state.position[2], ahead[0], ahead[1]))) {
        // The wait counts in the world's seconds, which run faster than real ones when the clock is sped up.
        held.current = Math.min(surroundings.vehicles.maxHold, held.current + (timeStore.paused ? 0 : step * timeStore.speed));
        vehicleHolds.set(vehicle.id, held.current);
        state = stateAt(vehicle.timeline, storyTime() - held.current);
        state.position = last.current;
      }
    }
    lightsRef.current.signal = state.hidden ? 0 : state.leg.signal ?? 0;
    // The lights are on while the car is moving; the brake lights while it is slowing down or standing in the way.
    if (last.current && !state.hidden) {
      const speed = Math.hypot(state.position[0] - last.current[0], state.position[2] - last.current[2]) / Math.max(step, 1e-3);
      lightsRef.current.moving = speed > 0.3 ? 1 : 0;
      lightsRef.current.brake = speed < lastSpeed.current - 0.2 ? 1 : 0;
      lastSpeed.current = speed;
    } else lightsRef.current.moving = 0;
    last.current = state.hidden ? null : state.position;
    const owner = vehicle.owner ? positions.get(vehicle.owner) : null;
    // Nobody to wait for and nothing in sight: the waits of the day are forgotten, so a moved clock cannot make them linger.
    if (state.hidden && !owner && held.current > 0) {
      held.current = 0;
      vehicleHolds.delete(vehicle.id);
    }
    openRef.current = owner && !state.hidden && Math.hypot(owner.x - state.position[0], owner.z - state.position[2]) < surroundings.vehicles.doorReach ? 1 : 0;
    if (state.hidden) vehiclePositions.delete(vehicle.id);
    else vehiclePositions.set(vehicle.id, { x: state.position[0], z: state.position[2] });
    car.visible = !state.hidden;
    if (state.hidden) {
      heading.current = null;
      return;
    }
    car.position.set(...state.position);
    if (heading.current === null) heading.current = state.heading;
    heading.current = turnToward(heading.current, state.heading, TURN_RATE * Math.min(delta, 0.05));
    car.rotation.y = heading.current;
  });
  return (
    <group ref={group} visible={false}>
      {vehicle.bus ? <BusModel /> : <CarModel model={vehicle.model} color={vehicle.color} openRef={openRef} lightsRef={lightsRef} />}
    </group>
  );
}

export default function Vehicles() {
  return vehicles.map((vehicle) => <Vehicle key={vehicle.id} vehicle={vehicle} />);
}
