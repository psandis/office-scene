// How much of standing, walking and running to show at a given speed, and how fast to play them.
export function smoothstep(from, to, value) {
  const t = Math.max(0, Math.min(1, (value - from) / (to - from)))
  return t * t * (3 - 2 * t)
}

export function gaitFor(speed, stride) {
  const moving = smoothstep(0.05, 0.7 * stride.walk * 0.6, speed)
  const switchAt = (stride.walk + stride.run) / 2
  const running = smoothstep(switchAt - 0.5 * stride.walk, switchAt + 0.5 * stride.walk, speed)
  // Both cycles are played at the rate that matches the ground passing under the feet.
  const rate = (natural) => Math.max(0.5, Math.min(1.8, speed / natural))
  return {
    idle: 1 - moving,
    walk: moving * (1 - running),
    run: moving * running,
    walkRate: rate(stride.walk),
    runRate: rate(stride.run),
  }
}
