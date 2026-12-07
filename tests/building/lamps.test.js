import { describe, expect, it } from "vitest";
import { buildGraph } from "../../src/building/brain/graph";
import { busWays, carWays } from "../../src/building/brain/plan";
import { people } from "../../src/building/brain/story";
import surroundings from "../../src/building/config/surroundings.json";

const { lamps, road } = surroundings;
const posts = [...lamps.xs.map((x) => [x, lamps.z]), ...lamps.extra.map(([x, z]) => [x, z])];
const graph = buildGraph();

// The shortest distance from a point to a line segment.
function distance(px, pz, [ax, az], [bx, bz]) {
  const dx = bx - ax;
  const dz = bz - az;
  const length = dx * dx + dz * dz;
  const t = length ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / length)) : 0;
  return Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
}

describe("street lamps", () => {
  it("stand clear of every way a person walks", () => {
    for (const edge of graph.edges.filter((e) => !e.kind)) {
      const a = graph.nodes[edge.a];
      const b = graph.nodes[edge.b];
      if (a[2] !== 0 || b[2] !== 0) continue;
      for (const [x, z] of posts) expect(distance(x, z, [a[0], a[1]], [b[0], b[1]]), `${edge.a} to ${edge.b} past ${x},${z}`).toBeGreaterThan(0.7);
    }
  });

  it("stand clear of the lanes of the street and of the routes of the cars and the bus", () => {
    for (const [x, z] of posts) for (const lane of road.lanes) expect(Math.abs(z - lane), `lamp ${x},${z} in a lane`).toBeGreaterThan(1.8);
    const routes = [busWays(), ...people.filter((p) => p.vehicle).map(carWays)];
    for (const way of routes) {
      for (const leg of [...way.in, ...way.out].filter((l) => l.points)) {
        for (let i = 1; i < leg.points.length; i++) {
          for (const [x, z] of posts) expect(distance(x, z, [leg.points[i - 1][0], leg.points[i - 1][2]], [leg.points[i][0], leg.points[i][2]]), `lamp ${x},${z} on a route`).toBeGreaterThan(1.6);
        }
      }
    }
  });
});
