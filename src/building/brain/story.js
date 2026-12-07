// The plans of everyone, built once from the schedule, and the story they tell: lines, notes and lift calls with
// the moment of the cycle they belong to.
import nav from "../config/navigation.json";
import schedule from "../config/schedule.json";
import { buildGraph } from "./graph";
import { eventsOf, sitPrep, stateAt } from "./itinerary";
import { DAY_SECONDS } from "./clockTime";
import { planBus, planCar, planDay } from "./plan";
import { timeStore } from "../world/timeStore";

const graph = buildGraph();
export const cycle = DAY_SECONDS;
// The time of the story is the time of the day of the world's clock, in seconds from midnight.
export const storyTime = () => (timeStore.hour / 24) * cycle;
export const people = schedule.people.map((person) => ({ ...person, timeline: planDay(person, graph, cycle) }));
// A line meant for someone else is said once both of them are seated: after the later of the two sit down.
for (const person of people) {
  for (const leg of person.timeline.legs) {
    for (const event of leg.events ?? []) {
      if (!event.with) continue;
      const partner = people.find((other) => other.id === event.with);
      const sits = partner.timeline.legs.filter((l) => l.kind === "sit");
      const there = sits.find((l) => l.start + l.seconds > leg.start - 60 && l.start < leg.start + leg.seconds) ?? sits[0];
      event.at = Math.max(sitPrep(leg), there.start - leg.start + sitPrep(there)) + event.after;
    }
  }
}

// The cars of the people who come by car.
export const vehicles = [
  ...people.filter((person) => person.vehicle).map((person) => ({ id: `${person.id}-car`, owner: person.id, model: nav.carSlots[person.start].model, color: nav.carSlots[person.start].color, timeline: planCar(person, person.timeline, cycle) })),
  ...people.filter((person) => person.bus).map((person) => ({ id: `${person.id}-bus`, bus: true, timeline: planBus(person, person.timeline, cycle) })),
];

export const names = { clerk: "Reception", ...Object.fromEntries(people.map((p) => [p.id, p.name])) };

export const events = people
  .flatMap((person) => eventsOf(person.timeline).map((event) => ({ ...event, person: person.id })))
  .sort((a, b) => a.time - b.time);

// The events between two moments of the running time, the cycle wrapped round.
export function eventsBetween(from, to) {
  const found = [];
  for (let round = Math.floor(from / cycle); round <= Math.floor(to / cycle); round++) {
    for (const event of events) {
      const at = round * cycle + event.time;
      if (at > from && at <= to) found.push({ ...event, at });
    }
  }
  return found.sort((a, b) => a.at - b.at);
}

// The clock of the story: HH:MM from the start time, a minute taking so many seconds.
export function clockText(seconds) {
  const [h, m] = schedule.clock.start.split(":").map(Number);
  const minutes = h * 60 + m + Math.floor(seconds / schedule.clock.secondsPerMinute);
  return `${String(Math.floor(minutes / 60) % 24).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

// What a person is doing at a moment of the running time, in a few words.
export function statusOf(person, elapsed) {
  const state = stateAt(person.timeline, storyTime());
  const leg = state.leg;
  if (state.hidden) return { text: "Not here", away: true };
  if (leg.kind === "ride") return { text: "In the lift" };
  if (leg.kind === "sit") return { text: leg.label ? `Sitting in ${leg.label}` : "Sitting", sitting: true };
  if (leg.kind === "stay") return { text: leg.label ? `In ${leg.label}` : "Standing" };
  if (person.vehicle && state.position[2] < -27) return { text: "Walking to the crossing" };
  return { text: "Walking" };
}

// The first moment someone comes to work and the first moment someone goes home from work, in hours of the day, from the
// schedule: the buttons of the clock jump to just before them. Visitors do not count.
export const dayMarks = (() => {
  const workers = people.filter((person) => !person.visitor);
  const present = (person) => person.timeline.legs.filter((leg) => leg.kind !== "away");
  const first = Math.min(...workers.map((person) => present(person)[0].start));
  const leaving = Math.min(...workers.map((person) => {
    const sits = person.timeline.legs.filter((leg) => leg.kind === "sit");
    const last = sits.at(-1);
    return last.start + last.seconds;
  }));
  return { arrive: (first - 10) / 3600, leave: (leaving - 10) / 3600 };
})();
