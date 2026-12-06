// What the light and the sky outside the window are like at a given hour. Pure, so it can be tested.
import * as THREE from 'three'
import time from '../data/time.json'

const COLORS = ['sunColor', 'skyTop', 'skyBottom']
const NUMBERS = ['sun', 'moon', 'env', 'ambient', 'lights', 'glass', 'stars', 'dark']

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

// The sun climbs from the right, is highest at midday and sets on the left, all behind the window wall.
// The same arc carried on below the horizon is the night, and the moon takes it half a turn later.
function arc(angle) {
  const { reach, peak, behind } = time.path
  return new THREE.Vector3(Math.cos(angle) * reach, Math.sin(angle) * peak, behind)
}

// A turn of 2 pi: from 0 at sunrise to pi at sunset, and on to 2 pi again at the next sunrise.
function sunAngle(hour) {
  const { rise, set } = time.sun
  const h = wrap(hour)
  const dayLength = set - rise
  const sinceRise = (h - rise + 24) % 24
  if (sinceRise <= dayLength) return (Math.PI * sinceRise) / dayLength
  return Math.PI + (Math.PI * (sinceRise - dayLength)) / (24 - dayLength)
}

export const sunPosition = (hour) => arc(sunAngle(hour))
export const moonPosition = (hour) => arc(sunAngle(hour) + Math.PI)

// The hands of the wall clock, in radians clockwise from twelve.
export function clockAngles(hour) {
  const h = wrap(hour)
  return { hour: ((h % 12) / 12) * Math.PI * 2, minute: ((h * 60) % 60) / 60 * Math.PI * 2 }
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
