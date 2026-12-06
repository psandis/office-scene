// The worker and the dog: where they are and what they are doing, from the time of day.
import people from '../data/people.json'
import { turnToward, paceToward, angleBetween, clampToRoom } from './walk'

const { worker: cfg, dog: dogCfg, room } = people
const chair = cfg.chair

// The shortest chain of places from one to another, over the links between them.
export function routeBetween(from, to, links = cfg.links) {
  if (from === to) return []
  const seen = new Map([[from, null]])
  const queue = [from]
  while (queue.length) {
    const here = queue.shift()
    for (const [a, b] of links) {
      const next = a === here ? b : b === here ? a : null
      if (next === null || seen.has(next)) continue
      seen.set(next, here)
      if (next === to) {
        const path = [to]
        for (let step = here; step !== from; step = seen.get(step)) path.unshift(step)
        return path
      }
      queue.push(next)
    }
  }
  return []
}

// Where the worker should be at a given hour.
export function intentAt(hour, day = cfg.day, otherwise = cfg.otherwise) {
  const entry = day.find((slot) => hour >= slot.from && hour < slot.to)
  return entry ? entry.at : otherwise
}

export function createWorker() {
  const out = cfg.places.out
  return { x: out.x, z: out.z, heading: Math.PI, speed: 0, sit: 0, node: 'out', route: [], visible: false, tuck: 0, entry: { ...cfg.places.approach } }
}

// Puts the worker straight at the resting place of an intent, for when the clock is moved.
export function placeWorker(w, intent) {
  const spot = cfg.places[intent]
  Object.assign(w, { x: spot.x, z: spot.z, speed: 0, node: intent, route: [], sit: intent === 'seat' ? 1 : 0, tuck: intent === 'seat' ? 1 : 0, visible: intent !== 'out' })
  w.heading = spot.heading ?? Math.PI
  w.entry = { ...cfg.places.approach }
  if (intent === 'seat') onSeat(w)
}

// Between standing and sitting the body slides from where the chair was entered to the seat.
const onSeat = (w) => {
  const { seat } = cfg.places
  w.x = w.entry.x + (seat.x - w.entry.x) * w.sit
  // Once seated, the chair rolls in under the desk.
  w.z = w.entry.z + (seat.z - w.entry.z) * w.sit + chair.tuckDistance * w.tuck
}

export function stepWorker(w, intent, dt) {
  if (dt <= 0) return
  const { motion, places, sit } = cfg

  if (w.node === 'seat') {
    if (intent === 'seat') {
      if (w.sit < 1) w.sit = Math.min(1, w.sit + dt / sit.seconds)
      else w.tuck = Math.min(1, w.tuck + dt / chair.seconds)
    } else if (w.tuck > 0) w.tuck = Math.max(0, w.tuck - dt / chair.seconds)
    else {
      w.sit = Math.max(0, w.sit - dt / sit.seconds)
      if (w.sit === 0) w.node = 'approach'
    }
    onSeat(w)
    w.speed = 0
    w.heading = places.seat.heading
    return
  }

  if (!w.route.length || w.route[w.route.length - 1] !== intent) w.route = routeBetween(w.node, intent)

  if (w.route.length) w.visible = true

  // The chair is entered by facing it first.
  if (w.route[0] === 'seat') {
    paceToward(w, 0, motion, dt)
    w.heading = turnToward(w.heading, places.seat.heading, motion.turnRate * dt)
    if (w.speed < 0.05 && angleBetween(w.heading, places.seat.heading) < sit.turnTolerance) {
      w.route = []
      w.node = 'seat'
      w.sit = 0
      w.entry = { x: w.x, z: w.z }
    }
    return
  }

  if (!w.route.length) {
    paceToward(w, 0, motion, dt)
    const face = places[w.node]?.heading
    if (face !== undefined) w.heading = turnToward(w.heading, face, motion.turnRate * dt)
    if (w.node === 'out') w.visible = false
    return
  }

  const target = places[w.route[0]]
  const toX = target.x - w.x
  const toZ = target.z - w.z
  const remaining = Math.hypot(toX, toZ)
  const last = w.route.length === 1
  const wanted = Math.atan2(toX, toZ)
  const off = angleBetween(wanted, w.heading)

  let pace = motion.speed
  // Brake in time for the last place, and turn on the spot rather than circle.
  if (last) pace = Math.min(pace, Math.sqrt(2 * motion.deceleration * 0.6 * remaining) + motion.creep)
  if (off > Math.PI / 3) pace = Math.min(pace, motion.creep)
  paceToward(w, pace, motion, dt)

  w.heading = turnToward(w.heading, wanted, motion.turnRate * dt)
  const travel = Math.min(w.speed * dt, remaining)
  w.x += Math.sin(w.heading) * travel
  w.z += Math.cos(w.heading) * travel

  if (Math.hypot(target.x - w.x, target.z - w.z) < motion.reach) {
    w.node = w.route.shift()
    if (!w.route.length) w.speed = Math.min(w.speed, motion.creep)
  }
}

export function createDog() {
  const { rest } = dogCfg
  return { x: rest.x, z: rest.z, heading: rest.heading, speed: 0, resting: true }
}

export function heel(leader) {
  const { behind, beside } = dogCfg.follow
  const forward = { x: Math.sin(leader.heading), z: Math.cos(leader.heading) }
  return { x: leader.x - forward.x * behind + forward.z * beside, z: leader.z - forward.z * behind - forward.x * beside }
}

// The dog trots at the worker's heel while there is somewhere to go, and lies down when the worker sits or leaves.
export function stepDog(dog, w, dt) {
  if (dt <= 0) return
  const { follow, motion, rest } = dogCfg
  const following = w.visible && w.sit < 0.01 && w.node !== 'seat'
  const target = following ? heel(w) : rest
  const away = Math.hypot(target.x - dog.x, target.z - dog.z)
  const byOwner = following && w.speed < 0.1 && Math.hypot(w.x - dog.x, w.z - dog.z) < follow.behind + 0.3
  const settled = away <= follow.stopAt || byOwner

  const pace = away * follow.eagerness + (following ? w.speed * 0.5 : motion.creep)
  paceToward(dog, settled ? 0 : Math.min(follow.maxSpeed, pace), motion, dt)

  const wanted = settled ? (following ? Math.atan2(w.x - dog.x, w.z - dog.z) : rest.heading) : Math.atan2(target.x - dog.x, target.z - dog.z)
  dog.heading = turnToward(dog.heading, wanted, motion.turnRate * dt)
  if (dog.speed > 0.02) {
    dog.x += Math.sin(dog.heading) * dog.speed * dt
    dog.z += Math.cos(dog.heading) * dog.speed * dt
    clampToRoom(dog, room)
  }
  dog.resting = !following && settled && dog.speed < 0.05
}

export const crew = { worker: createWorker(), dog: createDog() }
