import { describe, expect, it } from 'vitest'
import light from '../src/data/light.json'

const { sun, ground } = light

// The room: 4 m wide, 3 m deep and 2.7 m tall, with its middle at the origin.
const room = { halfWidth: 2, halfDepth: 1.5, height: 2.7 }

describe('sunlight through the window', () => {
  it('comes from outside the room, behind the window wall, and from above', () => {
    const [x, y, z] = sun.position
    expect(z).toBeLessThan(-room.halfDepth)
    expect(y).toBeGreaterThan(1)
    expect(Math.abs(x)).toBeLessThan(6)
  })

  it('shines at the middle of the room, steeply enough to land on the floor', () => {
    const [x, y, z] = sun.position
    const horizontal = Math.hypot(x, z)
    const elevation = (Math.atan2(y, horizontal) * 180) / Math.PI
    expect(elevation).toBeGreaterThan(25)
    expect(elevation).toBeLessThan(65)
  })

  it('has a shadow map that covers the whole room and its furniture', () => {
    const diagonal = Math.hypot(room.halfWidth * 2, room.halfDepth * 2, room.height)
    expect(sun.reach * 2).toBeGreaterThan(Math.hypot(room.halfWidth * 2, room.halfDepth * 2))
    expect(sun.far).toBeGreaterThan(Math.hypot(...sun.position) + diagonal / 2)
    expect(sun.near).toBeLessThan(Math.hypot(...sun.position))
  })

  it('leaves the walls and ceiling to catch light, not to block it', () => {
    expect(sun.intensity).toBeGreaterThan(0)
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
