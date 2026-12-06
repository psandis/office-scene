// Where the furniture of a meeting room stands, as plain numbers in the room's own frame (x from the room's middle,
// z from the corridor outward on the room's side), so the drawing and the walking of people agree on the places.
const KIT = 0.2;
export const MEETING_TABLE = { scale: 0.8, radius: (6.928 * KIT * 0.8) / 2 };
export const MEETING_CHAIR = { size: 0.5, backOffset: 0.07, approach: 0.95, pull: 0.45 };

export function meetingLayout(z) {
  const tables = [-0.7, 0.7].map((x) => ({ x, z, radius: MEETING_TABLE.radius }));
  const chairs = [-0.85, 0, 0.85].flatMap((x) => [-1, 1].map((side) => ({
    x,
    z: z + side * 0.85,
    rotation: side > 0 ? 0 : Math.PI,
  })));
  // The end chairs face the table: the chair's front is -z at rotation 0, which turns toward +x at -PI/2.
  chairs.push({ x: -1.65, z, rotation: -Math.PI / 2 }, { x: 1.65, z, rotation: Math.PI / 2 });
  return { tables, chairs };
}

// The chair's front faces -z at rotation 0, so a person on it looks the way of rotation + PI.
export function seatOnChair(chair) {
  const heading = chair.rotation + Math.PI;
  const forward = { x: Math.sin(heading), z: Math.cos(heading) };
  const at = { x: chair.x - forward.x * MEETING_CHAIR.backOffset, z: chair.z - forward.z * MEETING_CHAIR.backOffset };
  const from = { x: at.x - forward.x * MEETING_CHAIR.approach, z: at.z - forward.z * MEETING_CHAIR.approach };
  return { heading, at, from };
}
