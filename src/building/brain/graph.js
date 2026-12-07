// The walkable network of the building as a graph: places a person may stand on, and the straight, free lines
// between them. The open spaces come from navigation.json; the places in front of every chair come from the
// furniture itself, so a seat exists exactly where a chair does. Stairs are edges that carry their own climb.
import building from "../config/building.json";
import nav from "../config/navigation.json";
import surroundings from "../config/surroundings.json";
import { doorStand, getCarModel } from "../carModels";
import { LANDING, RISER, STEPS_PER_FLIGHT, floorLevel } from "../stairsGeometry";
import { seatingPlan, SOFA, wallSofaZ } from "../lobby";
import { meetingLayout, seatOnChair } from "../meeting";
import { workLayout } from "../work";

const { dimensions, stairs } = building;
// Feet stand 5 mm into the carpet, as everywhere in the scene.
export const GROUND_Y = -0.16;
export const floorY = (floor) => GROUND_Y + floor * dimensions.floorHeight;
const ROOM_Z = 4.05;

// A stair edge: the points of the climb from one floor's stair foot to the next, with their heights.
function climb(side, level) {
  const surface = (h) => h - building.site.floorDrop - 0.005;
  const base = floorLevel(level);
  const top = floorLevel(level + 1);
  const landing = base + STEPS_PER_FLIGHT * RISER;
  const x = (v) => side * v;
  const lane = 0.62;
  return [
    [x(stairs.innerX - 0.4), 0, surface(base)],
    [x(stairs.innerX + 0.1), -lane, surface(base)],
    [x(LANDING.x0 - 0.1), -lane, surface(landing)],
    [x(LANDING.x0 + 0.45), -lane, surface(landing)],
    [x(LANDING.x0 + 0.45), lane, surface(landing)],
    [x(LANDING.x0 - 0.1), lane, surface(landing)],
    [x(stairs.innerX + 0.1), lane, surface(top)],
    [x(stairs.innerX - 0.4), 0, surface(top)],
  ];
}

// The chairs of a room that a person can reach: the ones with free space at the side toward the aisle, that is,
// the chairs at the east end of a row and the end chairs; in a work room every chair.
function addSeats(room, chairs, nodes, edges, seats, kind) {
  const entrance = [room.doorX, room.side * (dimensions.corridorWidth / 2 + 0.65), room.floor];
  const door = `${room.id}.door`;
  nodes[door] = entrance;
  edges.push({ a: room.enterFrom, b: door });
  const isEnd = (c) => Math.abs(Math.abs(c.rotation) - Math.PI / 2) < 0.01;
  const eastMost = Math.max(...chairs.filter((c) => !isEnd(c)).map((c) => c.x));
  const reachable = [];
  chairs.forEach((chair, index) => {
    if (kind === "meeting" && !isEnd(chair) && Math.abs(chair.x - eastMost) > 0.01) return;
    if (kind === "meeting" && chair.x < 0) return;
    const seat = seatOnChair(chair);
    const id = `${room.id}.${index}`;
    const node = `${id}.approach`;
    nodes[node] = [room.cx + seat.from.x, seat.from.z, room.floor];
    seats[id] = {
      id, node, floor: room.floor, chair: true, hands: kind === "work" ? "desk" : "table", heading: seat.heading, hip: nav.sitHip,
      stand: [room.cx + seat.stand.x, seat.stand.z], at: [room.cx + seat.at.x, seat.at.z],
    };
    reachable.push({ node, z: seat.from.z });
  });

  // Two aisle points by the east wall, one at each depth of the seats; every seat is reached along the row.
  const aisleX = room.cx + 2.6;
  const near = reachable.reduce((p, q) => (Math.abs(q.z) < Math.abs(p.z) ? q : p));
  const far = reachable.reduce((p, q) => (Math.abs(q.z) > Math.abs(p.z) ? q : p));
  const aisleNear = `${room.id}.aisleNear`;
  const aisleFar = `${room.id}.aisleFar`;
  nodes[aisleNear] = [aisleX, near.z, room.floor];
  nodes[aisleFar] = [aisleX, far.z, room.floor];
  edges.push({ a: door, b: aisleNear });
  if (far !== near) edges.push({ a: aisleNear, b: aisleFar });
  for (const seat of reachable) edges.push({ a: Math.abs(Math.abs(seat.z) - Math.abs(near.z)) <= Math.abs(Math.abs(seat.z) - Math.abs(far.z)) ? aisleNear : aisleFar, b: seat.node });
}

export function buildGraph() {
  const nodes = {};
  for (const [id, p] of Object.entries(nav.nodes)) nodes[id] = [...p];
  const edges = nav.edges.map(([a, b]) => ({ a, b }));
  const seats = {};

  for (const room of nav.meetingRooms) addSeats(room, meetingLayout(room.side * ROOM_Z).chairs, nodes, edges, seats, "meeting");
  for (const room of nav.workRooms) addSeats(room, workLayout(room.side * ROOM_Z).chairs, nodes, edges, seats, "work");

  // Sofas in the lobby: two places on each, reached from the front.
  for (const lobby of nav.lobbyRooms) {
    const [from, to] = lobby.extent;
    const cx = (from + to) / 2;
    const plan = seatingPlan(lobby.side * ROOM_Z, to - from, Math.sign(cx));
    const sofa = plan.sofas[0];
    const forward = { x: 0, z: -lobby.side };
    [-0.55, 0.55].forEach((dx, i) => {
      const at = [cx + sofa.x + dx, sofa.z - forward.z * 0.07];
      const approach = [at[0], at[1] + forward.z * (SOFA.depth * SOFA.scale / 2 + 0.55)];
      const id = `${lobby.id}.${i}`;
      nodes[`${id}.approach`] = [...approach, 0];
      seats[id] = { id, node: `${id}.approach`, floor: 0, hands: "lap", heading: Math.atan2(forward.x, forward.z), at, hip: nav.sofaHip };
      edges.push({ a: lobby.side < 0 ? (cx < 0 ? "lobbyW" : "lobbyE") : "lobbyN", b: `${id}.approach` });
    });
  }

  // Lounge sofas: the sofa stands against the facade wall, reached from the front.
  for (const room of nav.loungeRooms) {
    const forwardZ = -room.side;
    const sofaZ = wallSofaZ(room.side, 1.12);
    const door = `${room.id}.door`;
    nodes[door] = [room.doorX, room.side * (dimensions.corridorWidth / 2 + 0.65), room.floor];
    edges.push({ a: room.enterFrom, b: door });
    const at = [room.cx - 0.55, sofaZ - forwardZ * 0.07];
    const approach = [at[0], at[1] + forwardZ * ((SOFA.depth / SOFA.scale * 1.12) / 2 + 0.55)];
    nodes[`${room.id}.0.approach`] = [...approach, room.floor];
    seats[`${room.id}.0`] = { id: `${room.id}.0`, node: `${room.id}.0.approach`, floor: room.floor, hands: "lap", heading: Math.atan2(0, forwardZ), at, hip: nav.sofaHip };
    edges.push({ a: door, b: `${room.id}.0.approach` });
  }

  // A person who comes by car stands at the side of the car, by its door, and walks along the gap between the cars.
  for (const [id, slot] of Object.entries(nav.carSlots)) {
    const { lot, vehicles } = surroundings;
    const x = lot.bayX0 + slot.bay * lot.bayStep;
    // The car stands nose toward -z, so its door side is +x and "along" runs the other way.
    const stand = doorStand(getCarModel(slot.model), vehicles.doorGap);
    const doorX = x + stand.out;
    nodes[id] = [doorX, vehicles.bayZ - stand.along, 0];
    nodes[`${id}.out`] = [doorX, vehicles.aisleZ, 0];
    edges.push({ a: id, b: `${id}.out` }, { a: `${id}.out`, b: "cw.far" });
  }

  for (const stair of nav.stairs) edges.push({ a: stair.from, b: stair.to, kind: "stairs", via: climb(stair.side, stair.level) });
  for (let floor = 0; floor < nav.lift.floors - 1; floor++) edges.push({ a: `liftIn.${floor}`, b: `liftIn.${floor + 1}`, kind: "lift" });

  const adjacent = Object.fromEntries(Object.keys(nodes).map((id) => [id, []]));
  for (const edge of edges) {
    adjacent[edge.a].push({ to: edge.b, edge });
    adjacent[edge.b].push({ to: edge.a, edge });
  }
  return { nodes, edges, adjacent, seats };
}

const span = (graph, a, b) => Math.hypot(graph.nodes[a][0] - graph.nodes[b][0], graph.nodes[a][1] - graph.nodes[b][1]) + 3 * Math.abs(graph.nodes[a][2] - graph.nodes[b][2]);

// The cheapest way between two nodes as a list of steps { from, to, edge }; null when there is none.
export function findRoute(graph, from, to, { avoid } = {}) {
  const best = { [from]: 0 };
  const via = {};
  const open = new Set([from]);
  while (open.size) {
    const current = [...open].reduce((a, b) => (best[a] <= best[b] ? a : b));
    open.delete(current);
    if (current === to) break;
    for (const { to: next, edge } of graph.adjacent[current]) {
      if (avoid && edge.kind === avoid) continue;
      const cost = best[current] + (edge.kind === "lift" ? 9 : edge.kind === "stairs" ? 12 : span(graph, current, next));
      if (best[next] === undefined || cost < best[next]) {
        best[next] = cost;
        via[next] = { from: current, edge };
        open.add(next);
      }
    }
  }
  if (best[to] === undefined) return null;
  const steps = [];
  for (let at = to; at !== from; at = via[at].from) steps.unshift({ from: via[at].from, to: at, edge: via[at].edge });
  return steps;
}

export const pointOf = (graph, id) => [graph.nodes[id][0], floorY(graph.nodes[id][2]), graph.nodes[id][1]];
