// The outside walls as plain numbers: one unbroken curtain of glass on all four sides, from corner to corner, with
// the entrance doors cut into the south wall of the ground floor. The drawing and the tests share these panes.
import building from "./config/building.json";

const { dimensions } = building;
export const ENTRANCE_HALF = 1.45;
export const MULLION_SPACING = 3.4;

export const glassBottom = 0.16;
export const glassTop = glassBottom + dimensions.wallHeight;

// Each side runs between its two corners; the entrance is a gap in the south side of the ground floor.
export function facadeSides(index) {
  const L = dimensions.length;
  const D = dimensions.depth;
  return [
    { name: "north", axis: "x", fixed: D / 2, from: -L / 2, to: L / 2, gaps: [] },
    { name: "south", axis: "x", fixed: -D / 2, from: -L / 2, to: L / 2, gaps: index === 0 ? [[-ENTRANCE_HALF, ENTRANCE_HALF]] : [] },
    { name: "west", axis: "z", fixed: -L / 2, from: -D / 2, to: D / 2, gaps: [] },
    { name: "east", axis: "z", fixed: L / 2, from: -D / 2, to: D / 2, gaps: [] },
  ];
}

export function facadePanes(index) {
  return facadeSides(index).flatMap((side) => {
    const cuts = [];
    let start = side.from;
    for (const [a, b] of side.gaps) {
      cuts.push([start, a]);
      start = b;
    }
    cuts.push([start, side.to]);
    return cuts.map(([from, to]) => ({ side: side.name, axis: side.axis, fixed: side.fixed, from, to }));
  });
}

// Posts: the corners, and every few metres along the long sides, and beside the stairwells at the ends.
export function facadePosts(index) {
  const L = dimensions.length;
  const D = dimensions.depth;
  const posts = [[-L / 2, -D / 2], [L / 2, -D / 2], [-L / 2, D / 2], [L / 2, D / 2]];
  const inGap = (x) => index === 0 && Math.abs(x) < ENTRANCE_HALF + 0.3;
  for (let x = -15.3; x <= 15.4; x += MULLION_SPACING) {
    posts.push([x, D / 2]);
    if (!inGap(x)) posts.push([x, -D / 2]);
  }
  for (const z of [-building.stairs.halfWidth - 0.05, building.stairs.halfWidth + 0.05]) posts.push([-L / 2, z], [L / 2, z]);
  return posts;
}
