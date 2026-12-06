// Where the camera stands when the visitor arrives or asks for the view again.
import ui from '../data/ui.json'

const { camera } = ui

// The room is wider than a phone held upright, so the camera backs off until all of it fits.
export function defaultView(aspect) {
  const direction = camera.direction
  const length = Math.hypot(...direction)
  const needed = camera.halfWidth / (Math.tan((camera.fov * Math.PI) / 360) * Math.max(aspect, 0.2))
  const distance = Math.min(camera.maxDistance, Math.max(camera.distance, needed))
  const position = camera.target.map((value, i) => value + (direction[i] / length) * distance)
  return { position, target: camera.target }
}
