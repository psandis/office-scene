// Where the furniture of a work room stands, in the room's own frame (x from its middle, z measured from the
// building's axis, positive on the north side), so that the drawing and the walking of people agree on the places.
export function workLayout(z) {
  const sign = Math.sign(z);
  const facing = z > 0 ? 0 : Math.PI;
  return {
    desks: [
      { x: -0.85, z: z - sign * 0.7, rotation: facing },
      { x: 0.85, z: z + sign * 0.8, rotation: facing + Math.PI },
    ],
    chairs: [
      { x: -0.85, z: z - sign * 1.35, rotation: facing + Math.PI },
      { x: 0.85, z: z + sign * 1.45, rotation: facing },
    ],
  };
}
