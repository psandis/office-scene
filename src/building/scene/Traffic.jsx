import { useFrame } from "@react-three/fiber";
import { useRef, useState } from "react";
import { storyTime } from "../brain/story";
import surroundings from "../config/surroundings.json";
import { tripsAt } from "../traffic/plan";
import { world } from "../traffic/world";
import { CarModel } from "./Car";

const { tops } = surroundings;
const SLOTS = 14;

// The cars of the street. They are not simulated: at every moment the plan of the traffic says which cars are on the
// street and where, from the time of the day alone, so the street is right whenever the clock is moved.
// A fixed number of cars is kept, and each trip takes a free one; a car is rebuilt only when it is given another model or colour.
export default function Traffic() {
  const refs = useRef([]);
  const lights = useRef(Array.from({ length: SLOTS }, () => ({ moving: 1, brake: 0 })));
  const owner = useRef(Array(SLOTS).fill(null));
  const [looks, setLooks] = useState(() => Array(SLOTS).fill(null));

  useFrame(() => {
    const now = tripsAt(world, storyTime());
    const ids = new Set(now.map(({ trip }) => trip.id));
    let changed = false;
    const next = looks.slice();
    // Free the cars of the trips that are over, and give the trips that are new a free one.
    owner.current.forEach((id, k) => {
      if (id !== null && !ids.has(id)) owner.current[k] = null;
    });
    for (const { trip } of now) {
      if (owner.current.includes(trip.id)) continue;
      const k = owner.current.indexOf(null);
      if (k < 0) continue;
      owner.current[k] = trip.id;
      if (!next[k] || next[k].model !== trip.model || next[k].color !== trip.color) { next[k] = { model: trip.model, color: trip.color }; changed = true; }
    }
    if (changed) setLooks(next);

    refs.current.forEach((group, k) => {
      if (!group) return;
      const found = now.find(({ trip }) => trip.id === owner.current[k]);
      group.visible = Boolean(found);
      if (!found) return;
      group.position.set(found.state.x, tops.road, found.state.z);
      group.rotation.y = found.trip.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      lights.current[k].moving = found.state.moving ? 1 : 0;
      lights.current[k].brake = found.state.braking ? 1 : 0;
    });
  });

  return looks.map((look, k) => (
    <group key={k} ref={(el) => { refs.current[k] = el; }} visible={false}>
      {look && <CarModel model={look.model} color={look.color} lightsRef={{ get current() { return lights.current[k]; } }} />}
    </group>
  ));
}
