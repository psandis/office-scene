import { useFrame } from "@react-three/fiber";
import useStore from "../../store";
import { timeStore } from "../world/timeStore";

// Lets the day pass once the visitor is in the world.
export default function TimeKeeper() {
  useFrame((_, delta) => {
    if (useStore.getState().introStage === "explore") timeStore.advance(Math.min(delta, 0.1));
  });
  return null;
}
