import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import useStore from "../../store";
import { cycle, eventsBetween, names, storyTime } from "../brain/story";
import { formatClock } from "../world/timeOfDay";
import { timeStore } from "../world/timeStore";

const BUBBLE_SECONDS = 4.5;

// Reads the story as time runs: lines become bubbles and chat, and the lift is called when someone waits for it.
export function Story() {
  const last = useRef(null);
  const timers = useRef({});
  const tick = useRef(0);

  useFrame(({ clock }) => {
    const now = storyTime();
    // The interface reads what people are doing about once a second.
    if (Math.abs(now - tick.current) >= 1) {
      tick.current = now;
      useStore.getState().setElapsed(clock.elapsedTime);
    }
    const before = last.current;
    last.current = now;
    // Nothing is replayed when the clock was moved by hand, and the turn of midnight carries on from the start of the day.
    if (before === null) return;
    const wrapped = now < before - cycle / 2;
    if (!wrapped && (now < before || now - before > cycle / 48)) return;
    if (wrapped && now + cycle - before > cycle / 48) return;
    const { say, hush, callElevator, elevatorFloor } = useStore.getState();
    for (const event of eventsBetween(before, wrapped ? now + cycle : now)) {
      if (event.kind === "lift") {
        if (elevatorFloor !== event.floor) callElevator(event.floor);
        continue;
      }
      const who = event.who ?? event.person;
      say({ who, name: names[who] ?? who, text: event.text, kind: event.kind, phone: event.phone, time: formatClock(timeStore.hour), key: `${event.person}-${event.at}` });
      if (event.kind === "say") {
        clearTimeout(timers.current[who]);
        timers.current[who] = setTimeout(() => hush(who), BUBBLE_SECONDS * 1000);
      }
    }
  });
  return null;
}
