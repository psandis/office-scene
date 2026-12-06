import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { stateAt } from "../brain/itinerary";
import { storyTime, vehicles } from "../brain/story";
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
  useFrame(({ clock }, delta) => {
    const car = group.current;
    if (!car) return;
    const state = stateAt(vehicle.timeline, storyTime(clock.elapsedTime));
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
      <CarModel model={vehicle.model} />
    </group>
  );
}

export default function Vehicles() {
  return vehicles.map((vehicle) => <Vehicle key={vehicle.id} vehicle={vehicle} />);
}
