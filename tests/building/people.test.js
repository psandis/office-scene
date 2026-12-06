import { describe, expect, it } from "vitest";
import * as THREE from "three";
import people from "../../src/building/config/people.json";
import { stateOnRoute } from "../../src/building/scene/People";

const routes = people.people.filter((p) => p.path).map((p) => ({ ...p, points: p.path.map((q) => new THREE.Vector3(...q)) }));

describe("people on a route", () => {
  it("never move faster than their pace and never jump", () => {
    for (const person of routes) {
      let last = stateOnRoute(person.points, 0, person.speed, person.dwell).position;
      for (let t = 0.05; t < 80; t += 0.05) {
        const now = stateOnRoute(person.points, t, person.speed, person.dwell).position;
        expect(now.distanceTo(last) / 0.05).toBeLessThanOrEqual(person.speed + 1e-6);
        last = now;
      }
    }
  });

  it("stand still at the ends and walk in between", () => {
    for (const person of routes) {
      const total = person.points.slice(1).reduce((a, p, i) => a + p.distanceTo(person.points[i]), 0);
      const trip = total / person.speed;
      expect(stateOnRoute(person.points, trip + person.dwell / 2, person.speed, person.dwell).walking).toBe(false);
      expect(stateOnRoute(person.points, trip / 2, person.speed, person.dwell).walking).toBe(true);
      expect(stateOnRoute(person.points, 2 * trip + person.dwell + person.dwell / 2, person.speed, person.dwell).walking).toBe(false);
    }
  });

  it("start and finish on the end points of their route", () => {
    for (const person of routes) {
      const first = person.points[0];
      const last = person.points.at(-1);
      expect(stateOnRoute(person.points, 0, person.speed, person.dwell).position.distanceTo(first)).toBeLessThan(1e-6);
      const total = person.points.slice(1).reduce((a, p, i) => a + p.distanceTo(person.points[i]), 0);
      expect(stateOnRoute(person.points, total / person.speed + 0.1, person.speed, person.dwell).position.distanceTo(last)).toBeLessThan(1e-6);
    }
  });
});
