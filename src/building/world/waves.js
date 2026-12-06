// The same waves in JavaScript and on the graphics card, so floating things ride the surface.
import lakeConfig from '../config/lake.json'
import pond from '../config/pond.json'

const lake = lakeConfig

const waves = pond.waves.map((wave) => {
  const angle = (wave.angle * Math.PI) / 180
  const k = (Math.PI * 2) / wave.length
  return { x: Math.cos(angle) * k, z: Math.sin(angle) * k, height: wave.height, speed: wave.speed }
})

// Waves die out towards the shore, which keeps the edge of the surface under the ground.
const CALM_FROM = lake.radius * 0.72
const CALM_TO = lake.radius * 1.02

export function waveHeight(x, z, time) {
  const distance = Math.hypot(x - lake.x, z - lake.z)
  const t = Math.max(0, Math.min(1, (distance - CALM_FROM) / (CALM_TO - CALM_FROM)))
  const open = 1 - t * t * (3 - 2 * t)
  return waves.reduce((sum, w) => sum + Math.sin(x * w.x + z * w.z + time * w.speed) * w.height, 0) * open
}

const number = (value) => value.toFixed(5)

export const waveShader = `
  float openWater(vec2 p) {
    return 1.0 - smoothstep(${number(CALM_FROM)}, ${number(CALM_TO)}, distance(p, vec2(${number(lake.x)}, ${number(lake.z)})));
  }
  float waveHeight(vec2 p, float t) {
    float h = 0.0;
    ${waves.map((w) => `h += sin(p.x * ${number(w.x)} + p.y * ${number(w.z)} + t * ${number(w.speed)}) * ${number(w.height)};`).join('\n    ')}
    return h * openWater(p);
  }
  vec2 waveSlope(vec2 p, float t) {
    vec2 s = vec2(0.0);
    ${waves.map((w) => `s += vec2(${number(w.x)}, ${number(w.z)}) * cos(p.x * ${number(w.x)} + p.y * ${number(w.z)} + t * ${number(w.speed)}) * ${number(w.height)};`).join('\n    ')}
    return s * openWater(p);
  }
`
