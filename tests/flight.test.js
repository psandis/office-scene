import { describe, expect, it } from 'vitest'
import intro from '../src/data/intro.json'
import { orbitView, createFlight, progressAt } from '../src/systems/flight'
import { defaultView } from '../src/systems/cameraView'

const { orbit, flight, captions, limits } = intro
const dt = 1 / 60

// The visitor may press enter at any moment of the welcome sway, on any shape of screen.
const starts = Array.from({ length: 16 }, (_, i) => (i * orbit.periodSeconds) / 16)
const aspects = [0.46, 1, 1.78]

function glideFrom(start, aspect) {
  const from = orbitView(start)
  return createFlight(from.eye, from.look, defaultView(aspect))
}

// The room: 4 m wide, 3 m deep and 2.7 m tall, open at the front.
const insideWalls = (eye) => Math.abs(eye.x) < 2.1 && eye.z > -1.6 && eye.z < 1.6 && eye.y > -0.1 && eye.y < 2.8

describe('welcome view', () => {
  it('sways gently, outside the room and in front of its open side', () => {
    const rate = (orbit.swayDegrees * 2 * Math.PI) / orbit.periodSeconds
    expect(rate).toBeLessThan(3)
    for (const start of starts) {
      const { eye } = orbitView(start)
      expect(insideWalls(eye)).toBe(false)
      expect(eye.z).toBeGreaterThan(2)
    }
  })
})

describe('opening flight', () => {
  it('begins where the camera is and ends exactly at the everyday view', () => {
    for (const aspect of aspects) {
      const from = orbitView(7)
      const end = defaultView(aspect)
      const glide = createFlight(from.eye, from.look, end)
      expect(glide(0).eye.distanceTo(from.eye)).toBeCloseTo(0)
      const last = glide(flight.seconds)
      expect(last.done).toBe(true)
      expect(last.eye.toArray()).toEqual(end.position.map((value) => expect.closeTo(value, 6)))
      expect(last.look.toArray()).toEqual(end.target.map((value) => expect.closeTo(value, 6)))
    }
  })

  it('starts and stops softly and never goes backwards', () => {
    let before = 0
    for (let time = dt; time <= flight.seconds; time += dt) {
      const now = progressAt(time)
      expect(now).toBeGreaterThanOrEqual(before)
      before = now
    }
    expect(progressAt(0.5)).toBeLessThan(0.01)
    expect(progressAt(flight.seconds)).toBe(1)
  })

  it('never moves or turns hard enough to tire the eyes, wherever it starts', () => {
    for (const aspect of aspects) {
      for (const start of starts) {
        const glide = glideFrom(start, aspect)
        let before = glide(0)
        for (let time = dt; time <= flight.seconds; time += dt) {
          const now = glide(time)
          expect(now.eye.distanceTo(before.eye) / dt, `speed from ${start} at aspect ${aspect}`).toBeLessThan(limits.speed)
          const was = before.look.clone().sub(before.eye).normalize()
          const is = now.look.clone().sub(now.eye).normalize()
          const turn = (Math.acos(Math.min(1, was.dot(is))) * 180) / Math.PI / dt
          expect(turn, `turn from ${start} at ${time.toFixed(1)} s, aspect ${aspect}`).toBeLessThan(limits.turnDegreesPerSecond)
          before = now
        }
      }
    }
  })

  it('stays outside the walls and above the floor all the way', () => {
    for (const aspect of aspects) {
      for (const start of starts) {
        const glide = glideFrom(start, aspect)
        for (let time = 0; time <= flight.seconds; time += 0.05) {
          const { eye } = glide(time)
          expect(insideWalls(eye), `inside the room from ${start} at ${time.toFixed(1)} s`).toBe(false)
          expect(eye.y).toBeGreaterThan(0.5)
        }
      }
    }
  })

  it('shows each title in turn within the flight', () => {
    captions.forEach((caption, i) => {
      expect(caption.at + caption.seconds).toBeLessThanOrEqual(flight.seconds)
      if (i) expect(caption.at).toBeGreaterThanOrEqual(captions[i - 1].at + captions[i - 1].seconds)
    })
  })
})
