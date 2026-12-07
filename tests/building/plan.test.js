import { describe, expect, it } from "vitest";
import { buildGraph } from "../../src/building/brain/graph";
import { eventsOf, sitPrep, stateAt } from "../../src/building/brain/itinerary";
import { planDay } from "../../src/building/brain/plan";
import schedule from "../../src/building/config/schedule.json";
import { DAY_SECONDS, toHour } from "../../src/building/brain/clockTime";
import { lobbyObstacles } from "../../src/building/lobby";
import { dayMarks, people as story } from "../../src/building/brain/story";

const graph = buildGraph();
const days = schedule.people.map((person) => ({ person, day: planDay(person, graph, DAY_SECONDS) }));

describe("the day of every person", () => {
  it("fits in the cycle", () => {
    for (const { person, day } of days) expect(day.used, person.id).toBeLessThan(DAY_SECONDS);
  });

  it("never jumps and never goes faster than a walk", () => {
    for (const { person, day } of days) {
      let last = null;
      const present = day.legs.filter((l) => l.kind !== "away");
      const from = present[0].start;
      const to = present.at(-1).start + present.at(-1).seconds;
      for (let t = from; t < to; t += 0.25) {
        const s = stateAt(day, t);
        if (!s.hidden && last && !last.hidden && s.leg.kind !== "ride" && last.leg.kind !== "ride") {
          const jump = Math.hypot(s.position[0] - last.position[0], s.position[1] - last.position[1], s.position[2] - last.position[2]);
          expect(jump / 0.25, `${person.id} at ${t.toFixed(1)}`).toBeLessThan(2.4);
        }
        last = s;
      }
    }
  });

  it("starts and ends away", () => {
    for (const { day } of days) {
      expect(stateAt(day, 0).hidden).toBe(true);
      expect(stateAt(day, DAY_SECONDS - 0.05).hidden).toBe(true);
    }
  });

  it("sits in every errand that has a seat, and stands up again", () => {
    for (const { person, day } of days) {
      const sits = day.legs.filter((l) => l.kind === "sit");
      expect(sits.length, person.id).toBe(person.errands.filter((e) => e.sit).length);
      for (const leg of sits) {
        expect(stateAt(day, leg.start + leg.seconds / 2).sit).toBe(1);
        expect(stateAt(day, leg.start + 0.001).sit).toBeLessThan(0.01);
        expect(stateAt(day, leg.start + leg.seconds - 0.001).sit).toBeLessThan(0.01);
      }
    }
  });

  it("ends each walk where the next leg begins", () => {
    for (const { person, day } of days) {
      const legs = day.legs.filter((l) => l.kind !== "away");
      for (let i = 1; i < legs.length; i++) {
        const end = legs[i - 1].kind === "walk" ? legs[i - 1].points.at(-1) : legs[i - 1].kind === "ride" ? [legs[i - 1].at[0], legs[i - 1].y1, legs[i - 1].at[1]] : legs[i - 1].kind === "sit" ? legs[i - 1].from : legs[i - 1].at;
        const begin = legs[i].kind === "walk" ? legs[i].points[0] : legs[i].kind === "ride" ? [legs[i].at[0], legs[i].y0, legs[i].at[1]] : legs[i].kind === "sit" ? legs[i].from : legs[i].at;
        expect(Math.hypot(end[0] - begin[0], end[1] - begin[1], end[2] - begin[2]), `${person.id} leg ${i}`).toBeLessThan(0.06);
      }
    }
  });

  it("calls the lift before riding and rides to the floor of the errand", () => {
    const aino = days.find((d) => d.person.id === "aino").day;
    const events = eventsOf(aino).filter((e) => e.kind === "lift");
    expect(events.map((e) => e.floor)).toEqual([0, 1, 1, 0]);
    const jari = days.find((d) => d.person.id === "jari").day;
    expect(eventsOf(jari).some((e) => e.kind === "lift")).toBe(false);
    expect(jari.legs.some((l) => l.kind === "ride")).toBe(false);
  });

  it("reaches the floor of each errand", () => {
    const top = (id) => Math.max(...days.find((d) => d.person.id === id).day.legs.filter((l) => l.kind === "sit").map((l) => l.at[1]));
    expect(top("aino")).toBeGreaterThan(3);
    expect(top("jari")).toBeGreaterThan(3);
    expect(top("sanna")).toBeGreaterThan(6.5);
    expect(top("mika")).toBeLessThan(0);
  });

  it("keeps people out of the furniture of the lobby while they walk on the ground floor", () => {
    for (const { person, day } of days) {
      for (const leg of day.legs.filter((l) => l.kind === "walk")) {
        for (const p of leg.points) {
          if (p[1] > 0 || p[2] > 6 || p[2] < -6.2) continue;
          for (const r of lobbyObstacles()) {
            const inside = p[0] > r.minX - 0.25 && p[0] < r.maxX + 0.25 && p[2] > r.minZ - 0.25 && p[2] < r.maxZ + 0.25;
            const own = leg.points.at(-1) === p;
            expect(inside && !own, `${person.id} at ${p[0].toFixed(1)},${p[2].toFixed(1)}`).toBe(false);
          }
        }
      }
    }
  });

  it("says its lines in order after sitting down", () => {
    for (const { day } of days) {
      const says = eventsOf(day).filter((e) => e.kind === "say");
      for (let i = 1; i < says.length; i++) expect(says[i].time).toBeGreaterThanOrEqual(says[i - 1].time);
    }
  });
});

describe("conversations", () => {
  it("are held only while both people are seated", () => {
    const sitsOf = (id) => story.find((p) => p.id === id).timeline.legs.filter((l) => l.kind === "sit");
    let heard = 0;
    for (const person of story) {
      for (const leg of person.timeline.legs) {
        for (const event of leg.events ?? []) {
          if (!event.with) continue;
          const time = leg.start + event.at;
          const seated = (id) => sitsOf(id).some((l) => time > l.start + sitPrep(l) && time < l.start + l.seconds - sitPrep(l));
          expect(seated(person.id), `${person.id}: ${event.text}`).toBe(true);
          expect(seated(event.with), `${event.with} hears ${person.id}: ${event.text}`).toBe(true);
          if (!event.phone) {
            // Without a phone one only talks with someone close by, on the same floor.
            const a = stateAt(person.timeline, time).position;
            const b = stateAt(story.find((p) => p.id === event.with).timeline, time).position;
            expect(Math.abs(a[1] - b[1]), `${person.id} and ${event.with} on one floor`).toBeLessThan(1);
            expect(Math.hypot(a[0] - b[0], a[2] - b[2]), `${person.id} and ${event.with} near each other: ${event.text}`).toBeLessThan(4.5);
          }
          heard += 1;
        }
      }
    }
    expect(heard).toBeGreaterThan(0);
  });
});

describe("chairs", () => {
  it("are pulled out before the person sits and pushed in once they are rolled in", () => {
    let pulled = 0;
    for (const { day } of days) {
      for (const leg of day.legs.filter((l) => l.kind === "sit" && l.chair)) {
        expect(stateAt(day, leg.start + 0.001).chairOut).toBeLessThan(0.01);
        expect(stateAt(day, leg.start + 0.6).chairOut).toBeGreaterThan(0.95);
        expect(stateAt(day, leg.start + 0.6 + 1.5).chairOut).toBeGreaterThan(0.95);
        expect(stateAt(day, leg.start + leg.seconds / 2).chairOut).toBe(0);
        expect(stateAt(day, leg.start + leg.seconds - 0.001).chairOut).toBeLessThan(0.01);
        // The person never goes through the chair: the person and the pulled chair move together.
        for (const window of [[0, 8], [leg.seconds - 8, leg.seconds]]) {
          let last = stateAt(day, leg.start + window[0]).position;
          for (let step = window[0] + 0.05; step < window[1]; step += 0.05) {
            const now = stateAt(day, leg.start + step).position;
            expect(Math.hypot(now[0] - last[0], now[2] - last[2]) / 0.05).toBeLessThan(1.6);
            last = now;
          }
        }
        pulled += 1;
      }
    }
    expect(pulled).toBeGreaterThan(0);
  });
});

import { vehicles } from "../../src/building/brain/story";

describe("vehicles", () => {
  const speedAt = (timeline, t) => {
    const a = stateAt(timeline, t).position;
    const b = stateAt(timeline, t + 0.05).position;
    return Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.05;
  };

  it("pull away and come to a stop smoothly instead of sliding off at full speed", () => {
    let departures = 0;
    for (const vehicle of vehicles) {
      const stay = vehicle.timeline.legs.find((l) => l.kind === "stay");
      const arrival = stay.start;
      const departure = stay.start + stay.seconds;
      expect(speedAt(vehicle.timeline, arrival - 0.1), `${vehicle.id} arriving`).toBeLessThan(0.8);
      expect(speedAt(vehicle.timeline, departure + 0.1), `${vehicle.id} leaving`).toBeLessThan(0.8);
      expect(speedAt(vehicle.timeline, departure + 2.5), `${vehicle.id} a little later`).toBeGreaterThan(speedAt(vehicle.timeline, departure + 0.1));
      departures += 1;
    }
    expect(departures).toBeGreaterThan(0);
  });
});

describe("the working day follows the clock of the world", () => {
  it("brings everyone to work in the morning and sends them home before evening", () => {
    for (const { person, day } of days) {
      const present = day.legs.filter((l) => l.kind !== "away");
      const arrives = toHour(present[0].start);
      const leaves = toHour(present.at(-1).start + present.at(-1).seconds);
      expect(arrives, `${person.id} arrives`).toBeGreaterThanOrEqual(7);
      expect(arrives, `${person.id} arrives`).toBeLessThan(11);
      expect(leaves, `${person.id} leaves`).toBeLessThan(19);
    }
  });

  it("leaves the building empty at night", () => {
    for (const hour of [0, 2, 4, 21, 23]) {
      for (const { person, day } of days) expect(stateAt(day, (hour / 24) * DAY_SECONDS).hidden, `${person.id} at ${hour}:00`).toBe(true);
    }
  });
});

describe("the buttons of the clock", () => {
  const present = (hour) => story.filter((p) => !stateAt(p.timeline, hour * 3600).hidden);
  const walking = (hour) => story.filter((p) => stateAt(p.timeline, hour * 3600).mode === "walk");

  it("Arrive lands just before the first person comes, and one comes within half a minute", () => {
    expect(present(dayMarks.arrive - 0.01).filter((p) => !p.visitor)).toHaveLength(0);
    expect(present(dayMarks.arrive + 30 / 3600).length).toBeGreaterThan(0);
  });

  it("Leave lands just before the first person goes home, and someone is leaving within a minute", () => {
    const sitting = (hour) => story.filter((p) => stateAt(p.timeline, hour * 3600).mode === "sit" && !p.visitor).length;
    expect(sitting(dayMarks.leave)).toBeGreaterThan(sitting(dayMarks.leave + 60 / 3600) - 1);
    expect(walking(dayMarks.leave + 45 / 3600).filter((p) => !p.visitor).length).toBeGreaterThan(0);
  });
});
