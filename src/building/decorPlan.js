// Where the decoration stands in a room, in the room's own frame, kept inside the room's width so that nothing
// ends up in the room next door. Pure numbers, used by the drawing and by the tests.
import { wallSofaZ } from "./lobby";

const WALL = 0.4;

export function loungeDecor(width, z) {
  const toward = Math.sign(z);
  const back = wallSofaZ(toward, 1.12);
  const half = width / 2 - WALL;
  const wide = half >= 2.4;
  return {
    back,
    plants: wide ? [-1.5, 1.5].map((x) => ({ x, z: back })) : [{ x: -half, z: back }],
    lamp: wide ? { x: 2.4, z: back } : null,
    // In a narrow room the flowers or the tree take the place of the second plant.
    seasonal: wide ? { x: -2.5, z: back } : { x: half, z: back },
  };
}

export function workDecor(width, z) {
  const sign = Math.sign(z);
  return { lamp: { x: width / 2 - 0.45, z: z + sign * 2.4 } };
}

export function meetingDecor(width, z) {
  const sign = Math.sign(z);
  return { flipchart: { x: width / 2 - 0.65, z: z + sign * 1.6 } };
}

// Everything that stands on the floor in a room, for the tests.
export function floorItems(type, width, z) {
  if (type === "lounge") {
    const d = loungeDecor(width, z);
    return [...d.plants, d.lamp, d.seasonal].filter(Boolean);
  }
  if (type === "work") return [workDecor(width, z).lamp];
  if (type === "meeting") return [meetingDecor(width, z).flipchart];
  return [];
}
