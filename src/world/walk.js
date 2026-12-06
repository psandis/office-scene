// Movement helpers shared by the worker and the dog: speed and heading change gradually.
export function turnToward(current, target, maxStep) {
  const difference = Math.atan2(Math.sin(target - current), Math.cos(target - current))
  return current + Math.max(-maxStep, Math.min(maxStep, difference))
}

export function paceToward(body, target, motion, dt) {
  const change = target - body.speed
  body.speed += Math.max(-motion.deceleration * dt, Math.min(motion.acceleration * dt, change))
}

export const angleBetween = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)))

export function clampToRoom(body, room) {
  body.x = Math.max(room.minX, Math.min(room.maxX, body.x))
  body.z = Math.max(room.minZ, Math.min(room.maxZ, body.z))
}
