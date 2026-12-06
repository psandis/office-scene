// Turns a person's list of errands into legs. The errands say where to go (a seat or a place of the graph),
// what to do there (sit or stand for so long) and what to say on the way; the graph decides the way.
import nav from "../config/navigation.json";
import surroundings from "../config/surroundings.json";
import building from "../config/building.json";
import { findRoute, floorY, pointOf } from "./graph";
import { SIT_RISE, buildTimeline, sitPrep } from "./itinerary";
import { MEETING_CHAIR } from "../meeting";

const { dimensions, elevator } = building;
const LIFT_FACING = Math.PI;

function liftRide(graph, step, speed) {
  const fromFloor = graph.nodes[step.from][2];
  const toFloor = graph.nodes[step.to][2];
  const travel = Math.log((Math.abs(toFloor - fromFloor) * dimensions.floorHeight) / elevator.arrivalTolerance) / elevator.travelSpeed;
  return {
    kind: "ride",
    at: [graph.nodes[step.from][0], graph.nodes[step.from][1]],
    y0: floorY(fromFloor),
    y1: floorY(toFloor),
    heading: LIFT_FACING,
    travel,
    rate: elevator.travelSpeed,
    doorClose: nav.lift.doorClose,
    doorOpen: nav.lift.doorOpen,
    seconds: nav.lift.doorClose + travel + nav.lift.doorOpen,
    events: [{ at: 0, kind: "lift", floor: toFloor }],
    speed,
  };
}

// The legs of a way along the graph, with a wait at the door of the lift when the way uses it.
export function legsAlong(graph, steps, speed) {
  const legs = [];
  let points = null;
  const flush = () => {
    if (points && points.length > 1) legs.push({ kind: "walk", points, speed });
    points = null;
  };
  steps.forEach((step, index) => {
    const next = steps[index + 1];
    if (step.edge.kind === "lift") {
      flush();
      legs.push(liftRide(graph, step, speed));
      return;
    }
    if (!points) points = [pointOf(graph, step.from)];
    if (step.edge.kind === "stairs") {
      const sign = step.edge.a === step.from ? 1 : -1;
      const via = step.edge.via.map(([x, z, y]) => [x, y, z]);
      points.push(...(sign > 0 ? via : [...via].reverse()));
      return;
    }
    // About to walk into the lift: wait at its door until it has come.
    if (next?.edge.kind === "lift" && step.to.startsWith("liftIn.")) {
      flush();
      const door = pointOf(graph, step.from);
      legs.push({ kind: "stay", at: door, seconds: nav.lift.wait, heading: 0, events: [{ at: 0, kind: "lift", floor: graph.nodes[step.from][2] }] });
      points = [door];
    }
    points.push(pointOf(graph, step.to));
  });
  flush();
  return legs;
}

const legLength = (points) => points.slice(1).reduce((sum, q, i) => sum + Math.hypot(q[0] - points[i][0], q[1] - points[i][1], q[2] - points[i][2]), 0);

const note = (text, who, at = 0) => (text ? [{ at, kind: "note", who, text }] : []);

const clearance = surroundings.vehicles;

// The way of a car from the edge of the map into its bay, and out of it again.
export function carWays(person) {
  const { lot } = surroundings;
  const x = lot.bayX0 + person.vehicle.bay * lot.bayStep;
  const y = surroundings.tops.road;
  const drive = (points, speed, extra = {}) => ({ kind: "walk", points, speed, ...extra });
  const [turnX, turnZ] = clearance.turnTo;
  return {
    park: [x, y, clearance.bayZ],
    in: [drive([[clearance.entryX, y, clearance.lane], [x + 4, y, clearance.lane]], clearance.laneSpeed), drive([[x + 4, y, clearance.lane], [x, y, -28.3], [x, y, clearance.bayZ]], clearance.lotSpeed)],
    out: [drive([[x, y, clearance.bayZ], [x, y, clearance.backTo]], clearance.lotSpeed, { reverse: true }), drive([[x, y, clearance.backTo], [x + turnX, y, turnZ], [clearance.exitX, y, clearance.lane]], clearance.laneSpeed)],
  };
}

export function planDay(person, graph, cycle) {
  const speed = person.speed ?? 1.3;
  const start = person.start;
  const arrival = person.vehicle ? carWays(person).in.reduce((sum, leg) => sum + legLength(leg.points) / leg.speed, 0) : 0;
  // Someone who comes by car starts to walk once the car has parked and the door has opened.
  const lead = (person.delay ?? 0) + (person.vehicle ? arrival + clearance.doorWait : 0);
  const legs = [{ kind: "away", seconds: lead }];
  let here = start;
  let first = true;

  for (const errand of person.errands) {
    const seat = graph.seats[errand.go];
    const target = seat ? seat.node : errand.go;
    const out = findRoute(graph, here, target, { avoid: errand.avoid });
    if (!out) throw new Error(`${person.id}: no way from ${here} to ${target}`);
    const way = legsAlong(graph, out, speed);
    if (first && way[0]) way[0].events = [...(way[0].events ?? []), ...note(errand.notes?.start, person.id)];
    legs.push(...way);
    first = false;

    const notes = errand.notes ?? {};
    const prep = sitPrep({ chair: seat?.chair });
    const says = (errand.say ?? []).map((line) => ({ at: prep + line.after, kind: "say", who: line.who ?? person.id, text: line.text, after: line.after, with: line.with, phone: line.phone }));
    if (seat) {
      const approach = pointOf(graph, seat.node);
      const at = [seat.at[0], approach[1], seat.at[1]];
      legs.push({
        kind: "sit", from: approach, at, heading: seat.heading, hip: seat.hip, seconds: errand.sit, chair: seat.chair, pull: MEETING_CHAIR.pull, seatId: seat.id, hands: seat.hands, stand: seat.stand ? [seat.stand[0], approach[1], seat.stand[1]] : undefined,
        events: [...note(notes.arrive, person.id, prep), ...says, ...note(notes.leave, person.id, errand.sit - prep)],
      });
    } else {
      legs.push({ kind: "stay", at: pointOf(graph, target), seconds: errand.stay ?? 5, heading: errand.face, events: [...note(notes.arrive, person.id), ...says.map((s) => ({ ...s, at: s.at - prep }))] });
    }
    here = target;
  }

  const home = findRoute(graph, here, start, { avoid: person.errands.at(-1)?.avoid });
  legs.push(...legsAlong(graph, home, speed));
  return buildTimeline(legs, cycle);
}

// What a car does for its owner: waits at the edge of the map out of sight, drives in, stays until the owner has
// come back and got in, backs out and drives away.
export function planCar(person, day, cycle) {
  const ways = carWays(person);
  const driveIn = ways.in.reduce((sum, leg) => sum + legLength(leg.points) / leg.speed, 0);
  const arrives = (person.delay ?? 0) + driveIn;
  const leaves = day.used + clearance.doorWait;
  const legs = [
    { kind: "away", seconds: person.delay ?? 0 },
    ...ways.in,
    { kind: "stay", at: ways.park, seconds: Math.max(1, leaves - arrives), heading: Math.PI },
    ...ways.out,
  ];
  return buildTimeline(legs, cycle);
}
