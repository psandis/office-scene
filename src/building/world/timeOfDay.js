// What the sky and the light are like at a given hour. Pure, so it can be tested.
import * as THREE from 'three'
import time from '../config/time.json'

const AXIS = new THREE.Vector3(0, 1, 0)

const COLORS = ['zenith', 'horizon', 'sunColor', 'cloud', 'hemiSky', 'hemiGround']
const NUMBERS = ['sun', 'moon', 'ambient', 'hemi', 'stars', 'dark']

const keys = time.keys.map((key) => ({
  ...key,
  ...Object.fromEntries(COLORS.map((name) => [name, new THREE.Color(key[name])])),
}))

const smooth = (t) => t * t * (3 - 2 * t)
const wrap = (hour) => ((hour % 24) + 24) % 24

function between(hour) {
  const h = wrap(hour)
  let i = keys.findIndex((key) => key.hour > h) - 1
  if (i < 0) i = keys.length - 2
  const from = keys[i]
  const to = keys[i + 1]
  return { from, to, t: smooth((h - from.hour) / (to.hour - from.hour)) }
}

export function lightingAt(hour) {
  const { from, to, t } = between(hour)
  const light = {}
  for (const name of NUMBERS) light[name] = from[name] + (to[name] - from[name]) * t
  for (const name of COLORS) light[name] = from[name].clone().lerp(to[name], t)
  return light
}

export function darknessAt(hour) {
  const { from, to, t } = between(hour)
  return from.dark + (to.dark - from.dark) * t
}

// A turn of 2 pi: from 0 at sunrise to pi at sunset, and on to 2 pi again at the next sunrise.
function rawSun(hour) {
  const { rise, set } = time.sun
  const dayLength = set - rise
  const sinceRise = (wrap(hour) - rise + 24) % 24
  const angle = sinceRise <= dayLength
    ? (Math.PI * sinceRise) / dayLength
    : Math.PI + (Math.PI * (sinceRise - dayLength)) / (24 - dayLength)
  return new THREE.Vector3(Math.cos(angle), Math.sin(angle), time.tilt).normalize()
}

// The moon keeps to the side of the sky opposite the sun. It stays low and sweeps only a little
// sideways, so that it is in view of the camp camera all night.
// It also climbs quickly after moonrise and stays high until just before it sets, as a stylised moon
// should, so that it clears the hills of the horizon.
const highest = 1 / Math.sqrt(1 + time.tilt * time.tilt)
function rawMoon(hour) {
  const sun = rawSun(hour)
  const climb = Math.tanh(time.moon.climb * (sun.y / highest)) / Math.tanh(time.moon.climb)
  return new THREE.Vector3(-sun.x * time.moon.sweep, -climb * highest * time.moon.flatten, -sun.z).normalize()
}

// The whole path is turned so that at midnight the moon stands right over what the camp camera looks at.
const midnightMoon = rawMoon(0)
const lookAtCamp = (time.moon.headingDegrees * Math.PI) / 180 + Math.PI
const turn = Math.atan2(Math.sin(lookAtCamp), Math.cos(lookAtCamp)) - Math.atan2(midnightMoon.x, midnightMoon.z)

// The sun rises in the east, is highest at midday and sets in the west; the night arc is the shorter way round.
export function sunDirection(hour) {
  return rawSun(hour).applyAxisAngle(AXIS, turn)
}

export function moonDirection(hour) {
  return rawMoon(hour).applyAxisAngle(AXIS, turn)
}

export function isEvening(hour) {
  const h = wrap(hour)
  return h >= time.evening.from || h < time.evening.to
}

export function formatClock(hour) {
  const minutes = Math.floor(wrap(hour) * 60)
  const pad = (n) => String(n).padStart(2, '0')
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`
}

export function phaseOf(hour) {
  const h = wrap(hour)
  return [...time.phases].reverse().find((phase) => h >= phase.from)?.name ?? time.phases.at(-1).name
}
