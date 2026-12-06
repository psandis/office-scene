import { describe, expect, it } from 'vitest'
import ui from '../src/data/ui.json'
import { defaultView } from '../src/systems/cameraView'

const { camera } = ui
const distanceOf = (view) => Math.hypot(...view.position.map((value, i) => value - view.target[i]))

describe('opening view', () => {
  it('looks at the middle of the room from the front', () => {
    const view = defaultView(16 / 9)
    expect(view.target).toEqual(camera.target)
    expect(view.position[2]).toBeGreaterThan(view.target[2])
    expect(distanceOf(view)).toBeCloseTo(camera.distance)
  })

  it('backs off on a narrow screen until the whole room fits', () => {
    const wide = distanceOf(defaultView(16 / 9))
    const phone = defaultView(0.46)
    const halfWidthSeen = distanceOf(phone) * Math.tan((camera.fov * Math.PI) / 360) * 0.46
    expect(distanceOf(phone)).toBeGreaterThan(wide)
    expect(halfWidthSeen).toBeGreaterThanOrEqual(camera.halfWidth - 0.01)
  })

  it('stays within the distances the visitor may zoom to', () => {
    for (const aspect of [0.2, 0.46, 1, 1.78, 3]) {
      const distance = distanceOf(defaultView(aspect))
      expect(distance).toBeGreaterThanOrEqual(camera.minDistance)
      expect(distance).toBeLessThanOrEqual(camera.maxDistance + 1e-9)
    }
  })

  it('never lets the camera go below the floor', () => {
    // The lowest the camera can be is when it looks level from as far away as it may go.
    const lowest = camera.target[1] - Math.cos(camera.maxPolar) * camera.maxDistance
    expect(lowest).toBeGreaterThan(0.5)
    expect(camera.minPolar).toBeGreaterThan(0)
  })
})
