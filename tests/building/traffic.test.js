import { describe, expect, it } from "vitest";
import { stateAt } from "../../src/building/brain/itinerary";
import { people, vehicles } from "../../src/building/brain/story";
import surroundings from "../../src/building/config/surroundings.json";
import { trafficDensity } from "../../src/building/trafficDensity";
import { DAY, tripState, tripsAt } from "../../src/building/traffic/plan";
import { busy, lanes, reserved, world, zone } from "../../src/building/traffic/world";

const { traffic } = surroundings;
const at = (hour, minute = 0) => hour * 3600 + minute * 60;
const CAR_HALF = 2.4;
const count = (from, to) => world.lanes.reduce((n, lane) => n + lane.trips.filter((t) => t.s >= at(from) && t.s < at(to)).length, 0);

describe("the density of the traffic by the hour", () => {
  it("has a value for every hour between 0 and 1", () => {
    expect(traffic.density).toHaveLength(24);
    for (const value of traffic.density) {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThanOrEqual(1);
    }
  });

  it("is quiet at night and busy when people go to work and come home", () => {
    expect(trafficDensity(3)).toBeLessThan(0.1);
    expect(trafficDensity(8)).toBeGreaterThan(0.8);
    expect(trafficDensity(17)).toBeGreaterThan(0.8);
    expect(trafficDensity(13)).toBeLessThan(trafficDensity(8));
    expect(trafficDensity(23.99)).toBeCloseTo(trafficDensity(0), 1);
  });
});

describe("the traffic is a function of the time of the day", () => {
  it("gives the same cars in the same places for the same moment, however the clock was moved before", () => {
    const first = tripsAt(world, at(8, 30)).map(({ trip, state }) => [trip.id, state.x, state.speed]);
    tripsAt(world, at(3));
    tripsAt(world, at(17, 10));
    tripsAt(world, at(8, 29));
    const again = tripsAt(world, at(8, 30)).map(({ trip, state }) => [trip.id, state.x, state.speed]);
    expect(again).toEqual(first);
    expect(first.length).toBeGreaterThan(0);
  });

  it("has many more cars at the start and the end of the working day than at night", () => {
    expect(count(7, 9)).toBeGreaterThan(count(2, 4) * 8);
    expect(count(16, 18)).toBeGreaterThan(count(2, 4) * 8);
    expect(count(12, 14)).toBeLessThan(count(7, 9));
  });

  it("is the same every day, also over midnight", () => {
    const before = tripsAt(world, DAY - 5).length;
    const after = tripsAt(world, DAY - 5 + DAY).length;
    expect(after).toBe(before);
  });
});

describe("the cars of the street", () => {
  it("keep their distance in a lane, at every moment of the day", () => {
    let nearest = Infinity;
    for (let t = 0; t < DAY; t += 2) {
      const cars = tripsAt(world, t);
      for (const lane of [0, 1]) {
        const xs = cars.filter(({ trip }) => trip.lane === lane).map(({ state }) => state.x).sort((a, b) => a - b);
        for (let i = 1; i < xs.length; i++) nearest = Math.min(nearest, xs[i] - xs[i - 1]);
      }
    }
    expect(nearest).toBeGreaterThan(12);
  });

  it("are never on the crossing while someone is on it, nor within the margins of it", () => {
    expect(busy.length).toBeGreaterThan(0);
    for (const [a, b] of busy) {
      for (let t = a - 0.2; t <= b + 0.2; t += 0.25) {
        for (const { state } of tripsAt(world, t)) {
          // The body of a car is about five metres long: it is on the crossing when any part of it is.
          const inside = state.x > zone.x[0] - CAR_HALF && state.x < zone.x[1] + CAR_HALF;
          expect(inside, `a car on the crossing at ${t.toFixed(1)} s`).toBe(false);
        }
      }
    }
  });

  it("stop at the stop line and wait while the crossing is busy, and then go", () => {
    let waiting = 0;
    for (const lane of world.lanes) {
      for (const trip of lane.trips.filter((x) => x.release !== null)) {
        const stopped = tripState(trip, trip.tau + traffic.brake + (trip.release - trip.tau - traffic.brake) / 2, world);
        expect(stopped.speed).toBeCloseTo(0, 6);
        expect(Math.abs(stopped.x - (surroundings.crosswalkX - trip.dir * traffic.stopOffset))).toBeLessThan(0.01);
        expect(tripState(trip, trip.release + 2 * traffic.brake + 1, world).speed).toBeCloseTo(traffic.speed, 5);
        waiting += 1;
      }
    }
    expect(waiting).toBeGreaterThan(0);
  });

  it("never speed up or slow down faster than a car can", () => {
    for (const lane of world.lanes) {
      for (const trip of lane.trips.filter((x) => x.release !== null).slice(0, 40)) {
        let last = tripState(trip, trip.s, world).speed;
        for (let t = trip.s + 0.1; t < trip.end; t += 0.1) {
          const speed = tripState(trip, t, world).speed;
          expect(Math.abs(speed - last) / 0.1, "acceleration").toBeLessThan(4);
          last = speed;
        }
      }
    }
  });

  it("leave the lanes alone while the vehicles of the people are using them", () => {
    let checked = 0;
    for (const [index, windows] of reserved.entries()) {
      for (const [a, b] of windows) {
        for (let t = a + 7; t <= b - 7; t += 0.5) {
          const here = tripsAt(world, t).filter(({ trip }) => trip.lane === index);
          expect(here.length, `lane ${index} at ${t.toFixed(1)} s`).toBe(0);
          checked += 1;
        }
      }
    }
    expect(checked).toBeGreaterThan(0);
  });
});

describe("the vehicles of the people and the people", () => {
  const moving = [];
  for (const vehicle of vehicles) {
    for (const leg of vehicle.timeline.legs.filter((l) => l.kind === "walk")) moving.push({ vehicle, leg });
  }

  it("are never on the crossing while someone is on it", () => {
    for (const { vehicle, leg } of moving) {
      for (let t = leg.start; t <= leg.start + leg.seconds; t += 0.25) {
        const [x, , z] = stateAt(vehicle.timeline, t).position;
        if (!(x > zone.x[0] - CAR_HALF && x < zone.x[1] + CAR_HALF && z > zone.z[0] && z < zone.z[1])) continue;
        const someone = busy.some(([a, b]) => t >= a - 0.2 && t <= b + 0.2);
        expect(someone, `${vehicle.id} on the crossing at ${t.toFixed(1)} s`).toBe(false);
      }
    }
  });

  it("never come near a person on foot while they move", () => {
    for (const { vehicle, leg } of moving) {
      const owner = vehicle.owner;
      for (let t = leg.start; t <= leg.start + leg.seconds; t += 0.25) {
        const car = stateAt(vehicle.timeline, t).position;
        for (const person of people) {
          const state = stateAt(person.timeline, t);
          if (state.hidden || state.mode === "sit") continue;
          const near = Math.hypot(state.position[0] - car[0], state.position[2] - car[2]);
          // Someone at a bus or at their own car stands beside it; everyone else stays well clear.
          if (person.id === owner || vehicle.bus) continue;
          expect(near, `${vehicle.id} and ${person.id} at ${t.toFixed(1)} s`).toBeGreaterThan(3);
        }
      }
    }
  });
});
