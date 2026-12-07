// A person's day as a timeline of legs that repeats every cycle. A leg is one of:
//   away  { seconds }                        out of sight, off the scene
//   walk  { points: [[x, y, z]...], speed }  along a line, up and down stairs too
//   stay  { at, seconds, heading }           standing still
//   sit   { from, at, heading, hip, seconds }  walks from `from` to the seat, sits, stays, stands up again
//   ride  { at, y0, y1, seconds, heading }   standing in the lift while it carries the person
// Legs may carry `events`: { at: seconds into the leg, ... }, which the story reads. Pure numbers, no scene.

export const SIT_RISE = 1.1;
// On a chair the person first pulls it out, sits, and rolls in with it to the table; it all happens again, reversed,
// when standing up.
export const CHAIR_PULL = 0.6;
export const CHAIR_STEP = 1;
export const CHAIR_ROLL = 0.9;
export const CHAIR_PREP = CHAIR_PULL + CHAIR_STEP + SIT_RISE + CHAIR_ROLL;
export const sitPrep = (leg) => (leg.chair ? CHAIR_PREP : SIT_RISE);
const smooth = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;

const length3 = (points) => points.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - points[i][0], p[1] - points[i][1], p[2] - points[i][2]), 0);

// A vehicle gets going and comes to a stop smoothly: with constant acceleration over `ease` seconds at either end that
// is marked `easeIn` or `easeOut`, instead of sliding off at full speed.
const ramps = (leg) => (leg.ease ?? 0) * ((leg.easeIn ? 0.5 : 0) + (leg.easeOut ? 0.5 : 0));
const walkSeconds = (leg) => length3(leg.points) / leg.speed + ramps(leg);

function walkedDistance(leg, local) {
  const r = leg.ease ?? 0;
  if (!r || (!leg.easeIn && !leg.easeOut)) return local * leg.speed;
  const total = walkSeconds(leg);
  const length = length3(leg.points);
  const speedUp = (t) => (t < r ? (t * t) / (2 * r) : t - r / 2);
  const early = leg.easeIn ? leg.speed * speedUp(local) : local * leg.speed;
  const late = leg.easeOut ? length - leg.speed * speedUp(total - local) : null;
  if (leg.easeIn && leg.easeOut) return local < total / 2 ? early : late;
  return leg.easeOut ? late : early;
}

export function buildTimeline(legs, cycle) {
  let start = 0;
  let heading = 0;
  const out = legs.map((leg) => {
    const seconds = leg.kind === "walk" ? walkSeconds(leg) : leg.seconds;
    const placed = { ...leg, start, seconds };
    if (leg.kind === "walk") {
      const a = leg.points.at(-2);
      const b = leg.points.at(-1);
      heading = Math.atan2(b[0] - a[0], b[2] - a[2]) + (leg.reverse ? Math.PI : 0);
    } else if (leg.heading !== undefined) heading = leg.heading;
    placed.endHeading = heading;
    start += seconds;
    return placed;
  });
  // The rest of the cycle is spent away, so that everyone comes round again together.
  if (cycle !== undefined && start < cycle) out.push({ kind: "away", start, seconds: cycle - start, endHeading: heading });
  return { legs: out, period: cycle ?? start, used: start };
}

function along(points, distance) {
  let remaining = distance;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const span = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    if (remaining <= span || i === points.length - 1) {
      const t = span ? Math.min(1, remaining / span) : 0;
      return { position: [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)], heading: Math.atan2(b[0] - a[0], b[2] - a[2]) };
    }
    remaining -= span;
  }
  return { position: points.at(-1), heading: 0 };
}

function sitState(leg, local) {
  const hold = leg.seconds - local;
  // The same sequence forward from the start and backward from the end.
  const t = Math.min(local, hold);
  if (!leg.chair) {
    const amount = smooth(Math.min(1, t / SIT_RISE));
    return { position: leg.from.map((v, i) => lerp(v, leg.at[i], amount)), heading: leg.heading, mode: amount > 0.02 ? "sit" : "idle", sit: amount, chairOut: 0, hidden: false, leg };
  }
  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const pull = smooth(clamp01(t / CHAIR_PULL));
  const step = smooth(clamp01((t - CHAIR_PULL) / CHAIR_STEP));
  const amount = smooth(clamp01((t - CHAIR_PULL - CHAIR_STEP) / SIT_RISE));
  const roll = smooth(clamp01((t - CHAIR_PULL - CHAIR_STEP - SIT_RISE) / CHAIR_ROLL));
  const stand = leg.stand;
  const pulledAt = [leg.at[0] - Math.sin(leg.heading) * leg.pull, leg.at[1], leg.at[2] - Math.cos(leg.heading) * leg.pull];
  // Beside the chair, into its place at the table, back onto the pulled-out chair, and rolled in with it.
  const afterStep = leg.from.map((v, i) => lerp(v, stand[i], step));
  const afterLower = afterStep.map((v, i) => lerp(v, pulledAt[i], amount));
  const position = afterLower.map((v, i) => lerp(v, leg.at[i], roll));
  // While stepping sideways the person looks where they walk; otherwise toward the table.
  const sideways = Math.atan2(stand[0] - leg.from[0], stand[2] - leg.from[2]);
  const stepping = t > CHAIR_PULL && t < CHAIR_PULL + CHAIR_STEP;
  const heading = stepping ? sideways : leg.heading;
  const out = roll < 1 ? pull * (1 - roll) : 0;
  return { position, heading, mode: stepping ? "walk" : amount > 0.02 ? "sit" : "idle", sit: amount, chairOut: out, hidden: false, leg };
}

// How much of a person is there while stepping out of a vehicle or into one: 0 to 1 in the first and last half second.
function fadeOf(timeline, leg, local) {
  const legs = timeline.legs;
  const at = legs.indexOf(leg);
  const before = legs[(at + legs.length - 1) % legs.length];
  const after = legs[(at + 1) % legs.length];
  let fade = 1;
  if (before.kind === "away" && local < 0.5) fade = Math.min(fade, smooth(local / 0.5));
  if (after.kind === "away" && leg.seconds - local < 0.5) fade = Math.min(fade, smooth((leg.seconds - local) / 0.5));
  return fade;
}

export function stateAt(timeline, time) {
  const t = ((time % timeline.period) + timeline.period) % timeline.period;
  const index = timeline.legs.findIndex((leg) => t < leg.start + leg.seconds);
  const leg = timeline.legs[index === -1 ? timeline.legs.length - 1 : index];
  const local = t - leg.start;
  const before = timeline.legs[(timeline.legs.indexOf(leg) + timeline.legs.length - 1) % timeline.legs.length];

  if (leg.kind === "walk") {
    const { position, heading } = along(leg.points, Math.max(0, Math.min(walkedDistance(leg, local), length3(leg.points))));
    // A vehicle backing out looks the way it came from.
    return { position, heading: leg.reverse ? heading + Math.PI : heading, mode: "walk", sit: 0, hidden: false, leg };
  }
  if (leg.kind === "sit") return sitState(leg, local);
  if (leg.kind === "ride") {
    // The cabin waits for its doors to close, then eases toward the floor exactly as the lift itself does.
    const moving = Math.max(0, local - leg.doorClose);
    const progress = moving >= leg.travel ? 1 : 1 - Math.exp(-leg.rate * moving);
    return { position: [leg.at[0], lerp(leg.y0, leg.y1, progress), leg.at[1]], heading: leg.heading, mode: "idle", sit: 0, hidden: false, leg };
  }
  if (leg.kind === "stay") return { position: leg.at, heading: leg.heading ?? before.endHeading, mode: "idle", sit: 0, hidden: false, leg, fade: fadeOf(timeline, leg, local) };
  return { position: [0, 0, 0], heading: 0, mode: "idle", sit: 0, hidden: true, leg };
}

// Every event of a timeline with the moment in the cycle it happens at.
export function eventsOf(timeline) {
  return timeline.legs.flatMap((leg) => (leg.events ?? []).map((event) => ({ ...event, time: leg.start + (event.at ?? 0) })));
}
