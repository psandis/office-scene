// Where the cars of the street stand along their lanes when the page opens: spread evenly, a little at random, so that
// they never come in a bunch. Pure numbers, tested.
export function startPositions(total, limit, random) {
  const perLane = [0, 0];
  const count = Math.ceil(total / 2);
  const length = 2 * limit;
  return Array.from({ length: total }, (_, i) => {
    const east = i % 2 === 0;
    const slot = perLane[east ? 0 : 1]++;
    const dir = east ? 1 : -1;
    return -dir * limit + dir * (slot + 0.5 + (random() - 0.5) * 0.4) * (length / count);
  });
}

// The gap along the lane between each car and the one ahead of it, for the cars that drive the same way.
export function gapsAhead(xs, east, limit) {
  const dir = east ? 1 : -1;
  const lane = xs.filter((_, i) => (i % 2 === 0) === east).sort((a, b) => (a - b) * dir);
  return lane.map((x, i) => ((lane[(i + 1) % lane.length] - x) * dir + 2 * limit) % (2 * limit));
}
