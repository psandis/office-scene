// The time of day, shared by the light, the window, the clocks and the people.
import time from '../data/time.json'

let hour = time.startHour
let speed = 1
let paused = false
let version = 0
let minute = Math.floor(hour * 60)
const listeners = new Set()

const changed = () => {
  version++
  listeners.forEach((listener) => listener())
}

export const timeStore = {
  get hour() {
    return hour
  },
  get speed() {
    return speed
  },
  get paused() {
    return paused
  },
  subscribe(listener) {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },
  // Changes whenever something worth redrawing has: once a game minute, or on any setting.
  version: () => version,
  advance(seconds) {
    if (paused) return
    hour = (hour + (seconds * speed * 24) / (time.dayMinutes * 60)) % 24
    if (Math.floor(hour * 60) !== minute) {
      minute = Math.floor(hour * 60)
      changed()
    }
  },
  set(wanted) {
    hour = ((wanted % 24) + 24) % 24
    minute = Math.floor(hour * 60)
    changed()
  },
  setSpeed(wanted) {
    speed = wanted
    changed()
  },
  togglePause() {
    paused = !paused
    changed()
  },
}
