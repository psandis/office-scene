// The traffic of the street as a pure function of the time of day, like the ducks of the lake: the same moment always
// gives the same cars in the same places, however the clock was moved. Nothing is simulated and nothing remembers.
//
// A trip is a car that drives along a lane from one edge of the map to the other. Trips start in slots a few seconds
// apart; a slot has a car with a probability that follows the hour (busy at the start and the end of the working day,
// quiet at night). A car stops at the crossing while someone is on it and goes when it is clear; the plan is worked out
// once for the whole day, from when the people cross, and a car is only started if it has room: no two cars in a
// lane are close, and none comes where a person's own vehicle drives.
import { trafficDensity } from "../trafficDensity";

export const DAY = 24 * 3600;
const hash = (a, b) => {
  const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

// The distance from the edge of the map at which a car, driving the way of `dir`, has gone `u` seconds.
export const laneX = (dir, limit, speed, u) => -dir * limit + dir * speed * u;

export function planTraffic({ busy, reserved, lanes, limit, crossX, p, models, colors }) {
  const total = (2 * limit) / p.speed;
  const plan = { lanes: [], limit, params: p };

  lanes.forEach((lane, index) => {
    const trips = [];
    let freeAt = -Infinity;
    const slots = Math.floor(DAY / p.slotSeconds);
    for (let n = 0; n < slots; n++) {
      const s = n * p.slotSeconds + hash(index + 11, n + 77) * p.slotSeconds * 0.4;
      if (hash(index * 7919, n) >= trafficDensity(s / 3600) * p.fill) continue;
      const stopX = crossX - lane.dir * p.stopOffset;
      const tau = s + Math.abs(stopX - laneX(lane.dir, limit, p.speed, 0)) / p.speed;
      // Wait for the crossing to be clear of people, if it is not; at most so long.
      let release = null;
      // A car that goes past the crossing needs it clear for a moment; one that starts from the stop line, for longer.
      const overlaps = (r, after) => busy.find(([a, b]) => a < r + after && b > r - p.margins.before);
      if (overlaps(tau, p.margins.pass)) {
        let r = tau + p.brake;
        for (let guard = 0; guard < 50; guard++) {
          const hit = overlaps(r, p.margins.restart);
          if (!hit) break;
          r = hit[1] + p.margins.before;
        }
        if (r - tau > p.maxWait) continue;
        release = r;
      }
      // Only one car waits at the stop line, and none comes before the one before it has gone.
      if (tau < freeAt + 4) continue;
      const delayEnd = release === null ? s + total : release + 2 * p.brake + (total - (tau - s) - p.brake);
      // The lane is held for another vehicle of the people: no car that would be on it then.
      if ((reserved[index] ?? []).some(([a, b]) => s < b && delayEnd > a)) continue;
      if (release !== null) freeAt = release + 2 * p.brake;
      trips.push({
        id: `${index}-${n}`, lane: index, dir: lane.dir, z: lane.z, s, tau, release, end: delayEnd,
        model: models[Math.floor(hash(index + 3, n) * models.length)],
        color: colors[Math.floor(hash(index + 5, n) * colors.length)],
      });
    }
    plan.lanes.push({ trips, longest: Math.max(0, ...trips.map((t) => t.end - t.s)) });
  });
  return plan;
}

// Where a trip is, and how fast, at a moment: the time of the car runs ahead of the clock and stops while it waits.
export function tripState(trip, t, plan) {
  const { params: p, limit } = plan;
  const b = p.brake;
  const base = trip.tau - trip.s;
  let u;
  let rate = 1;
  if (trip.release === null || t <= trip.tau - b) u = t - trip.s;
  else if (t <= trip.tau + b) {
    const k = t - (trip.tau - b);
    u = base - b + k - (k * k) / (4 * b);
    rate = 1 - k / (2 * b);
  } else if (t <= trip.release) {
    u = base;
    rate = 0;
  } else if (t <= trip.release + 2 * b) {
    const k = t - trip.release;
    u = base + (k * k) / (4 * b);
    rate = k / (2 * b);
  } else u = base + b + (t - trip.release - 2 * b);
  return { x: laneX(trip.dir, limit, p.speed, u), z: trip.z, speed: rate * p.speed, braking: trip.release !== null && t > trip.tau - b && t <= trip.release, moving: rate > 0.04 };
}

// The trips that are on the map at a moment of the day (the day goes round).
export function tripsAt(plan, time) {
  const t = ((time % DAY) + DAY) % DAY;
  const found = [];
  for (const lane of plan.lanes) {
    for (const when of [t, t + DAY]) {
      // Binary search for the first trip that could still be on the map.
      let low = 0;
      let high = lane.trips.length;
      const from = when - lane.longest - 1;
      while (low < high) {
        const mid = (low + high) >> 1;
        if (lane.trips[mid].s < from) low = mid + 1;
        else high = mid;
      }
      for (let i = low; i < lane.trips.length && lane.trips[i].s <= when; i++) {
        const trip = lane.trips[i];
        if (when <= trip.end) found.push({ trip, state: tripState(trip, when, plan) });
      }
    }
  }
  return found;
}
