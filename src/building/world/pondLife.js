// Decides where the lilies and reeds grow and where the ducks swim.
import lakeConfig from '../config/lake.json'
import pond from '../config/pond.json'
import { seededRandom } from './noise'

const lake = lakeConfig

function around(angle, distance) {
  return { x: lake.x + Math.cos(angle) * distance, z: lake.z + Math.sin(angle) * distance }
}

export function lilyPads() {
  const { pads, seed } = pond
  const rand = seededRandom(seed)
  const result = []

  for (let cluster = 0; cluster < pads.clusters; cluster++) {
    const angle = ((cluster + rand() * 0.7) / pads.clusters) * Math.PI * 2
    const centre = around(angle, lake.radius * (pads.from + rand() * (pads.to - pads.from)))
    for (let i = 0; i < pads.perCluster; i++) {
      const size = pads.size * (0.55 + rand() * 0.75)
      const x = centre.x + (rand() - 0.5) * pads.spread * 2
      const z = centre.z + (rand() - 0.5) * pads.spread * 2
      const flower = rand() < pads.flowerShare
      const pick = rand()
      const turn = rand() * Math.PI * 2
      const crowded = result.some((other) => Math.hypot(other.x - x, other.z - z) < (other.size + size) * 0.8)
      const distance = Math.hypot(x - lake.x, z - lake.z)
      const inside = distance >= lake.radius * pads.from * 0.95 && distance <= lake.radius * pads.to
      if (!crowded && inside) result.push({ x, z, size, turn, flower, pick })
    }
  }
  return result
}

export function reeds() {
  const { reeds: settings, seed } = pond
  const rand = seededRandom(seed + 1)
  const result = []

  for (let clump = 0; clump < settings.clumps; clump++) {
    const degrees = ((clump + rand() * 0.8) / settings.clumps) * 360
    // One stretch of shore stays open, so the water can be seen up close.
    if (degrees > settings.openFrom && degrees < settings.openTo) continue
    const distance = lake.radius * (settings.from + rand() * (settings.to - settings.from))
    const centre = around((degrees * Math.PI) / 180, distance)
    for (let i = 0; i < settings.perClump; i++) {
      const x = centre.x + (rand() - 0.5) * 1.1
      const z = centre.z + (rand() - 0.5) * 1.1
      result.push({ x, z, y: lake.ground, turn: rand() * 6.28, scale: 0.6 + rand() * 0.7, pick: rand() })
    }
  }
  return result
}

export function duckPosition(duck, time) {
  const turn = (duck.start + time / duck.seconds) * Math.PI * 2
  const radius = lake.radius * duck.orbit * (1 + Math.sin(turn * 3) * 0.08)
  return around(turn, radius)
}
