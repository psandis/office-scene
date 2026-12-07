// Turns a person's list of errands into legs. The errands say where to go (a seat or a place of the graph),
// what to do there (sit or stand for so long) and what to say on the way; the graph decides the way.
import nav from "../config/navigation.json";
import surroundings from "../config/surroundings.json";
import building from "../config/building.json";
import { findRoute, floorY, pointOf } from "./graph";
import { carModels, getCarModel } from "../carModels";
import { toSeconds } from "./clockTime";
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
const bayOf = (person) => nav.carSlots[person.start].bay;
const bayX = (person) => surroundings.lot.bayX0 + bayOf(person) * surroundings.lot.bayStep;

// The way of a car from the edge of the map into its bay, and out of it again.
// Rounds the corners of a polyline with curves, so that a car turns instead of pivoting.
export function rounded(points, radius) {
  if (points.length < 3) return points;
  const out = [points[0]];
  for (let i = 1; i < points.length - 1; i++) {
    const [a, b, c] = [points[i - 1], points[i], points[i + 1]];
    const back = Math.min(radius, Math.hypot(b[0] - a[0], b[2] - a[2]) / 2);
    const forward = Math.min(radius, Math.hypot(c[0] - b[0], c[2] - b[2]) / 2);
    const toward = (from, to, d) => {
      const length = Math.hypot(to[0] - from[0], to[2] - from[2]) || 1;
      return [from[0] + ((to[0] - from[0]) / length) * d, from[1], from[2] + ((to[2] - from[2]) / length) * d];
    };
    const start = toward(b, a, back);
    const end = toward(b, c, forward);
    for (let k = 0; k <= 6; k++) {
      const t = k / 6;
      out.push([(1 - t) ** 2 * start[0] + 2 * (1 - t) * t * b[0] + t ** 2 * end[0], b[1], (1 - t) ** 2 * start[2] + 2 * (1 - t) * t * b[2] + t ** 2 * end[2]]);
    }
  }
  out.push(points.at(-1));
  return out;
}

// Backing out of a bay: straight back until the nose is clear of the cars on both sides, then in a curve that turns the
// car until its nose points along the lane, a short stop, and straight ahead. `arc` gives the points of the curve.
export function backingOut(x, y, noseClear, lane, turns) {
  const radius = lane - noseClear;
  const points = [[x, y, clearance.bayZ], [x, y, noseClear]];
  for (let k = 1; k <= turns; k++) {
    const angle = (k / turns) * (Math.PI / 2);
    points.push([x + radius - radius * Math.cos(angle), y, noseClear + radius * Math.sin(angle)]);
  }
  // A short straight at the end, so that the nose points exactly along the lane.
  const end = [x + radius + 0.4, y, lane];
  points.push(end);
  return { points, radius, end };
}

export function carWays(person) {
  const x = bayX(person);
  const y = surroundings.tops.road;
  const drive = (points, speed, extra = {}) => ({ kind: "walk", points: rounded(points, clearance.turnRadius), speed, ...extra });
  const model = getCarModel(nav.carSlots[person.start].model);
  // The longest car there is stands in the next bay, so its tail reaches this far; the nose must be past it before turning.
  const neighbourTail = clearance.bayZ + Math.max(...carModels.map((m) => m.length)) / 2;
  const noseClear = neighbourTail + model.length / 2 + clearance.noseMargin;
  const back = backingOut(x, y, noseClear, clearance.lane, clearance.arcPoints);
  const turned = Math.PI * 1.5;
  return {
    park: [x, y, clearance.bayZ],
    in: [drive([[clearance.entryX, y, clearance.lane], [x + 4, y, clearance.lane]], clearance.laneSpeed), drive([[x + 4, y, clearance.lane], [x, y, -28.3], [x, y, clearance.bayZ]], clearance.lotSpeed, { easeOut: true, ease: clearance.ease, signal: 1 })],
    out: [
      { kind: "walk", points: back.points, speed: clearance.lotSpeed, reverse: true, easeIn: true, easeOut: true, ease: clearance.ease },
      { kind: "stay", at: back.end, seconds: clearance.gearPause, heading: turned, gear: true, signal: -1 },
      { kind: "walk", points: [back.end, [clearance.exitX, y, clearance.lane]], speed: clearance.laneSpeed, easeIn: true, ease: clearance.ease, signal: -1, signalSeconds: clearance.signalSeconds },
    ],
    back,
  };
}

// The way of a bus along the lane to the stop and away from it, slowing before the stop and speeding up after it.
export function busWays() {
  const { bus } = surroundings;
  const y = surroundings.tops.road;
  const drive = (points, speed) => ({ kind: "walk", points, speed });
  return {
    in: [drive([[bus.entryX, y, bus.lane], [bus.stopX - bus.slowFrom, y, bus.lane]], bus.speed), { ...drive([[bus.stopX - bus.slowFrom, y, bus.lane], [bus.stopX, y, bus.lane]], bus.slowSpeed), easeOut: true, ease: bus.ease }],
    out: [{ ...drive([[bus.stopX, y, bus.lane], [bus.stopX + bus.slowFrom, y, bus.lane]], bus.slowSpeed), easeIn: true, ease: bus.ease }, drive([[bus.stopX + bus.slowFrom, y, bus.lane], [bus.exitX, y, bus.lane]], bus.speed)],
    stop: [bus.stopX, y, bus.lane],
  };
}

export function planDay(person, graph, cycle) {
  const speed = person.speed ?? 1.3;
  const start = person.start;
  const delay = toSeconds(person.from);
  const arrival = person.bus ? busWays().in.reduce((sum, leg) => sum + legLength(leg.points) / leg.speed, 0) : person.vehicle ? carWays(person).in.reduce((sum, leg) => sum + legLength(leg.points) / leg.speed, 0) : 0;
  // Someone who comes by car starts to walk once the car has parked and the door has opened.
  const lead = (toSeconds(person.from)) + (person.bus ? arrival + surroundings.bus.doorWait / 2 : person.vehicle ? arrival + clearance.doorWait : 0);
  const legs = [{ kind: "away", seconds: lead }];
  const doorFacing = person.vehicle ? Math.atan2(bayX(person) - graph.nodes[person.start][0], clearance.bayZ - graph.nodes[person.start][1]) : person.bus ? Math.PI : null;
  const door = (seconds) => ({ kind: "stay", at: pointOf(graph, person.start), seconds, heading: doorFacing });
  if (doorFacing !== null) legs.push(door(clearance.doorPause));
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
        kind: "sit", label: nav.labels[seat.id.split(".")[0]], from: approach, at, heading: seat.heading, hip: seat.hip, seconds: errand.sit * 60, chair: seat.chair, pull: MEETING_CHAIR.pull, seatId: seat.id, hands: seat.hands, stand: seat.stand ? [seat.stand[0], approach[1], seat.stand[1]] : undefined,
        events: [...note(notes.arrive, person.id, prep), ...says, ...note(notes.leave, person.id, errand.sit * 60 - prep)],
      });
    } else {
      legs.push({ kind: "stay", label: nav.labels[errand.go], at: pointOf(graph, target), seconds: (errand.stay ?? 0.1) * 60, heading: errand.face, events: [...note(notes.arrive, person.id), ...says.map((s) => ({ ...s, at: s.at - prep }))] });
    }
    here = target;
  }

  const home = findRoute(graph, here, start, { avoid: person.errands.at(-1)?.avoid });
  legs.push(...legsAlong(graph, home, speed));
  if (doorFacing !== null) legs.push(door(clearance.doorPause));
  return buildTimeline(legs, cycle);
}

// What a car does for its owner: waits at the edge of the map out of sight, drives in, stays until the owner has
// come back and got in, backs out and drives away.
export function planCar(person, day, cycle) {
  const ways = carWays(person);
  const driveIn = ways.in.reduce((sum, leg) => sum + legLength(leg.points) / leg.speed, 0);
  const arrives = (toSeconds(person.from)) + driveIn;
  const leaves = day.used + clearance.doorWait;
  const legs = [
    { kind: "away", seconds: toSeconds(person.from) },
    ...ways.in,
    { kind: "stay", at: ways.park, seconds: Math.max(1, leaves - arrives), heading: Math.PI },
    ...ways.out,
  ];
  return buildTimeline(legs, cycle);
}

// A bus comes for its passenger twice: to bring them, and, at the end of the day, to take them home from the stop.
export function planBus(person, day, cycle) {
  const ways = busWays();
  const driveIn = ways.in.reduce((sum, leg) => sum + legLength(leg.points) / leg.speed, 0);
  const wait = surroundings.bus.doorWait;
  const first = (toSeconds(person.from)) + driveIn;
  const home = day.used + 2;
  const heading = Math.PI / 2;
  const legs = [
    { kind: "away", seconds: toSeconds(person.from) }, ...ways.in,
    { kind: "stay", at: ways.stop, seconds: wait, heading }, ...ways.out,
    { kind: "away", seconds: Math.max(1, home - 4 - driveIn - (first + wait + ways.out.reduce((sum, leg) => sum + legLength(leg.points) / leg.speed, 0))) }, ...ways.in,
    { kind: "stay", at: ways.stop, seconds: wait, heading }, ...ways.out,
  ];
  return buildTimeline(legs, cycle);
}
