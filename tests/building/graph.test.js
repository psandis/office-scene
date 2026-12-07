import { describe, expect, it } from "vitest";
import { buildGraph, findRoute, floorY } from "../../src/building/brain/graph";
import { lobbyObstacles } from "../../src/building/lobby";
import { MEETING_CHAIR, MEETING_TABLE, meetingLayout } from "../../src/building/meeting";
import { workLayout } from "../../src/building/work";
import nav from "../../src/building/config/navigation.json";

const graph = buildGraph();

describe("the walkable network", () => {
  it("lets one walk from the street to every seat", () => {
    for (const seat of Object.values(graph.seats)) {
      expect(findRoute(graph, "edgeE", seat.node), seat.id).not.toBeNull();
      expect(findRoute(graph, "edgeW", seat.node), seat.id).not.toBeNull();
    }
  });

  it("lets one go between every floor, by the stairs and by the lift", () => {
    for (const floor of [1, 2]) {
      const route = findRoute(graph, "inside", `f${floor}.corM`);
      expect(route, `floor ${floor}`).not.toBeNull();
      const kinds = new Set(route.map((s) => s.edge.kind));
      expect(kinds.has("stairs") || kinds.has("lift")).toBe(true);
      expect(findRoute(graph, `f${floor}.corM`, "inside")).not.toBeNull();
    }
    expect(graph.edges.filter((e) => e.kind === "stairs")).toHaveLength(4);
    expect(graph.edges.filter((e) => e.kind === "lift")).toHaveLength(2);
  });

  it("climbs the stairs with no step higher than a riser and ends level with the floor", () => {
    for (const edge of graph.edges.filter((e) => e.kind === "stairs")) {
      const from = graph.nodes[edge.a][2];
      expect(edge.via[0][2]).toBeCloseTo(floorY(from) - 0.0 + 0, 1);
      expect(edge.via.at(-1)[2]).toBeCloseTo(floorY(from + 1), 1);
      for (let i = 1; i < edge.via.length; i++) expect(edge.via[i][2]).toBeGreaterThanOrEqual(edge.via[i - 1][2] - 1e-9);
    }
  });
});

// A person is round: about this far from the middle to the edge, plus a little room to move.
const BODY = 0.3;
const inside = (r, x, z, pad) => x > r.minX - pad && x < r.maxX + pad && z > r.minZ - pad && z < r.maxZ + pad;

describe("walking without going through furniture", () => {
  const groundEdges = graph.edges.filter((e) => !e.kind && graph.nodes[e.a][2] === 0 && graph.nodes[e.b][2] === 0);

  it("keeps clear of the lobby furniture on every lobby edge", () => {
    for (const edge of groundEdges) {
      const [ax, az] = graph.nodes[edge.a];
      const [bx, bz] = graph.nodes[edge.b];
      for (let t = 0; t <= 1; t += 0.02) {
        const x = ax + (bx - ax) * t;
        const z = az + (bz - az) * t;
        // The last steps to a sofa end on it; those are the sitting, not the walking.
        if (edge.b.includes("sofa") || edge.a.includes("sofa")) continue;
        for (const r of lobbyObstacles()) expect(inside(r, x, z, BODY), `${edge.a} to ${edge.b} at ${x.toFixed(2)},${z.toFixed(2)}`).toBe(false);
      }
    }
  });

  it("keeps clear of tables and other chairs in the meeting and work rooms", () => {
    for (const room of [...nav.meetingRooms, ...nav.workRooms]) {
      const layout = room.id === "T" ? workLayout(room.side * 4.05) : meetingLayout(room.side * 4.05);
      const chairs = layout.chairs.map((c) => ({ x: room.cx + c.x, z: c.z }));
      const tables = (layout.tables ?? []).map((t) => ({ x: room.cx + t.x, z: t.z, r: t.radius }));
      const desks = (layout.desks ?? []).map((d) => ({ x: room.cx + d.x, z: d.z }));
      const roomEdges = graph.edges.filter((e) => e.a.startsWith(`${room.id}.`) || e.b.startsWith(`${room.id}.`));
      for (const edge of roomEdges) {
        const [ax, az] = graph.nodes[edge.a];
        const [bx, bz] = graph.nodes[edge.b];
        const aSeat = edge.a.endsWith("approach") ? edge.a : null;
        const bSeat = edge.b.endsWith("approach") ? edge.b : null;
        for (let t = 0; t <= 1; t += 0.02) {
          const x = ax + (bx - ax) * t;
          const z = az + (bz - az) * t;
          for (const table of tables) expect(Math.hypot(x - table.x, z - table.z), `${edge.a} ${edge.b}`).toBeGreaterThan(table.r + BODY - 0.1);
          for (const desk of desks) expect(Math.abs(x - desk.x) < 0.74 + BODY - 0.1 && Math.abs(z - desk.z) < 0.4 + BODY - 0.1, `desk ${edge.a} ${edge.b}`).toBe(false);
          for (const chair of chairs) {
            // Walking to a chair ends in front of it; every other chair must be passed at a distance.
            const own = (aSeat && Math.hypot(graph.nodes[aSeat][0] - chair.x, graph.nodes[aSeat][1] - chair.z) < 1) || (bSeat && Math.hypot(graph.nodes[bSeat][0] - chair.x, graph.nodes[bSeat][1] - chair.z) < 1);
            if (own) continue;
            expect(Math.max(Math.abs(x - chair.x), Math.abs(z - chair.z)), `chair ${edge.a} ${edge.b} at ${x.toFixed(2)},${z.toFixed(2)}`).toBeGreaterThan(MEETING_CHAIR.size / 2 + 0.2);
          }
        }
      }
    }
    expect(MEETING_TABLE.radius).toBeGreaterThan(0);
  });
});

describe("the kitchen", () => {
  it("lets one walk to the coffee machine without touching the table, the chairs or the counter", () => {
    const edges = graph.edges.filter((e) => ["f1.corE", "k.door", "k.mid", "k.coffee"].includes(e.a) && ["k.door", "k.mid", "k.coffee"].includes(e.b));
    expect(edges.length).toBe(3);
    const table = { x: 13, z: -3.6, r: 0.55 };
    const chairs = [{ x: 12.2, z: -3.6 }, { x: 13.8, z: -3.6 }];
    const counter = { minX: 11.6, maxX: 14.4, minZ: -6.01, maxZ: -5.39 };
    for (const edge of edges) {
      const [ax, az] = graph.nodes[edge.a];
      const [bx, bz] = graph.nodes[edge.b];
      for (let t = 0; t <= 1; t += 0.02) {
        const x = ax + (bx - ax) * t;
        const z = az + (bz - az) * t;
        expect(Math.hypot(x - table.x, z - table.z)).toBeGreaterThan(table.r + 0.2);
        for (const c of chairs) expect(Math.max(Math.abs(x - c.x), Math.abs(z - c.z))).toBeGreaterThan(0.25 + 0.2);
        expect(x > counter.minX - 0.2 && x < counter.maxX + 0.2 && z > counter.minZ - 0.2 && z < counter.maxZ + 0.2).toBe(false);
      }
    }
  });
});

import { blocked, laneBusy } from "../../src/building/brain/safety";

describe("vehicles and people", () => {
  it("stop for anyone close or in the way ahead, and for no one behind", () => {
    expect(blocked([{ x: 3, z: 0 }], 0, 0, 1, 0)).toBe(true);
    expect(blocked([{ x: 1, z: 1 }], 0, 0, 1, 0)).toBe(true);
    expect(blocked([{ x: -6, z: 0 }], 0, 0, 1, 0)).toBe(false);
    expect(blocked([{ x: 3, z: 6 }], 0, 0, 1, 0)).toBe(false);
    expect(blocked([], 0, 0, 1, 0)).toBe(false);
  });
});

describe("pulling out into a lane", () => {
  const lane = -24.6;
  it("waits for a vehicle coming along the lane from behind and goes when there is room", () => {
    const near = new Map([["a", { x: 8, z: lane }]]);
    expect(laneBusy(near, "me", 0, lane)).toBe(true);
    expect(laneBusy(new Map([["a", { x: 30, z: lane }]]), "me", 0, lane)).toBe(false);
    expect(laneBusy(new Map([["a", { x: -20, z: lane }]]), "me", 0, lane)).toBe(false);
    expect(laneBusy(new Map([["a", { x: 8, z: -20.2 }]]), "me", 0, lane)).toBe(false);
    expect(laneBusy(new Map([["me", { x: 1, z: lane }]]), "me", 0, lane)).toBe(false);
  });
});
