import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { stateAt } from "../brain/itinerary";
import { positions } from "../brain/registry";
import { storyTime, vehicles } from "../brain/story";
import surroundings from "../config/surroundings.json";
import { BusModel } from "./Bus";
import { CarModel } from "./Car";

const TURN_RATE = 2.2;
const turnToward = (current, target, maxStep) => {
  const difference = Math.atan2(Math.sin(target - current), Math.cos(target - current));
  return current + Math.max(-maxStep, Math.min(maxStep, difference));
};

// The cars and the bus of the people. Nothing is simulated: where a vehicle is, is its timeline at the time of the day,
// like everything else, so it is right whenever the clock is moved.
function Vehicle({ vehicle }) {
  const group = useRef();
  const heading = useRef(null);
  const before = useRef(null);
  // How far the owner's door is to be open: 1 while the owner stands by the car, 0 otherwise.
  const openRef = useRef(0);
  const lightsRef = useRef({ moving: 0, brake: 0, signal: 0 });
  const speedBefore = useRef(0);

  useFrame((_, delta) => {
    const car = group.current;
    if (!car) return;
    const step = Math.min(delta, 0.05);
    const state = stateAt(vehicle.timeline, storyTime());
    car.visible = !state.hidden;
    if (state.hidden) {
      heading.current = null;
      before.current = null;
      lightsRef.current.moving = 0;
      lightsRef.current.signal = 0;
      openRef.current = 0;
      return;
    }
    // The signal is on for the whole of the turn into a bay, and for the first seconds of pulling out into the lane.
    const since = (((storyTime() % vehicle.timeline.period) + vehicle.timeline.period) % vehicle.timeline.period) - state.leg.start;
    lightsRef.current.signal = state.leg.signal && (state.leg.signalSeconds === undefined || since < state.leg.signalSeconds) ? state.leg.signal : 0;
    // The lights follow how the vehicle moves: on while it moves, and the brake lights while it slows down.
    if (before.current) {
      const speed = Math.hypot(state.position[0] - before.current[0], state.position[2] - before.current[2]) / Math.max(step, 1e-3);
      lightsRef.current.moving = speed > 0.3 ? 1 : 0;
      lightsRef.current.brake = speed < speedBefore.current - 0.2 ? 1 : 0;
      speedBefore.current = speed;
    } else lightsRef.current.moving = 0;
    before.current = state.position;
    const owner = vehicle.owner ? positions.get(vehicle.owner) : null;
    openRef.current = owner && Math.hypot(owner.x - state.position[0], owner.z - state.position[2]) < surroundings.vehicles.doorReach ? 1 : 0;
    car.position.set(...state.position);
    if (heading.current === null) heading.current = state.heading;
    heading.current = turnToward(heading.current, state.heading, TURN_RATE * step);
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
