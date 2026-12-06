import { describe, expect, it } from 'vitest'
import light from '../src/data/light.json'
import time from '../src/data/time.json'
import { sunPosition, moonPosition } from '../src/world/timeOfDay'

const { sun, ground } = light

// The room: 4 m wide, 3 m deep and 2.7 m tall, with its middle at the origin.
const room = { halfWidth: 2, halfDepth: 1.5, height: 2.7 }
const hours = Array.from({ length: 96 }, (_, i) => i * 0.25)

describe('light through the window', () => {
  it('always comes from outside the room, behind the window wall', () => {
    for (const hour of hours) {
      expect(sunPosition(hour).z).toBeLessThan(-room.halfDepth)
      expect(moonPosition(hour).z).toBeLessThan(-room.halfDepth)
    }
  })

  it('has the sun above the floor by day and the moon above it by night', () => {
    expect(sunPosition(13).y).toBeGreaterThan(2)
    expect(sunPosition(1).y).toBeLessThan(-1)
    expect(moonPosition(1).y).toBeGreaterThan(0)
    expect(moonPosition(13).y).toBeLessThan(0)
  })

  it('has a shadow map that covers the whole room and its furniture from wherever the light comes', () => {
    const diagonal = Math.hypot(room.halfWidth * 2, room.halfDepth * 2, room.height)
    expect(sun.reach * 2).toBeGreaterThan(Math.hypot(room.halfWidth * 2, room.halfDepth * 2))
    for (const hour of hours) {
      const at = sunPosition(hour)
      at.y = Math.max(at.y, time.path.minHeight)
      expect(sun.far).toBeGreaterThan(at.length() + diagonal / 2)
      expect(sun.near).toBeLessThan(at.length())
    }
  })

  it('shines into the room steeply enough to land on the floor, never skimming it', () => {
    for (const hour of hours) {
      const at = sunPosition(hour)
      if (at.y <= 0) continue
      const lifted = Math.max(at.y, time.path.minHeight)
      const elevation = (Math.atan2(lifted, Math.hypot(at.x, at.z)) * 180) / Math.PI
      expect(elevation).toBeGreaterThan(7)
    }
  })

  it('has a bias that keeps the shadows from speckling', () => {
    expect(sun.bias).toBeLessThan(0)
  })
})

describe('shadow under the room', () => {
  it('sits just below the floor and is wider than the room', () => {
    expect(ground.y).toBeLessThan(0)
    expect(ground.y).toBeGreaterThan(-0.2)
    expect(ground.width).toBeGreaterThan(room.halfWidth * 2)
    expect(ground.depth).toBeGreaterThan(room.halfDepth * 2)
    expect(ground.core).toBeGreaterThanOrEqual(0)
    expect(ground.core).toBeLessThan(1)
    expect(ground.opacity).toBeGreaterThan(0)
    expect(ground.opacity).toBeLessThanOrEqual(1)
  })
})
