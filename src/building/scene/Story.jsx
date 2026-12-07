import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import useStore from "../../store";
import { eventsBetween, names, storyTime } from "../brain/story";
import { formatClock } from "../world/timeOfDay";
import { timeStore } from "../world/timeStore";

const BUBBLE_SECONDS = 4.5;

// Reads the story as time runs: lines become bubbles and chat, and the lift is called when someone waits for it.
export function Story() {
  const last = useRef(null);
  const timers = useRef({});
  const tick = useRef(0);

  useFrame(({ clock }) => {
    const now = storyTime(clock.elapsedTime);
    // The interface reads what people are doing about once a second.
    if (now - tick.current >= 1) {
      tick.current = now;
      useStore.getState().setElapsed(clock.elapsedTime);
    }
    const before = last.current;
    last.current = now;
    // After a long pause (a hidden tab) nothing is replayed.
    if (before === null || now - before > 3) return;
    const { say, hush, callElevator, elevatorFloor } = useStore.getState();
    for (const event of eventsBetween(before, now)) {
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
