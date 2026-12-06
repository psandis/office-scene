// Repeatable random numbers, so the world looks the same on every visit.
export function seededRandom(seed) {
  let state = seed
  return () => {
    state = (state * 16807) % 2147483647
    return (state - 1) / 2147483646
  }
}

function lattice(x, z) {
  const value = Math.sin(x * 127.1 + z * 311.7) * 43758.5453
  return value - Math.floor(value)
}

export function smoothstep(from, to, value) {
  const t = Math.max(0, Math.min(1, (value - from) / (to - from)))
  return t * t * (3 - 2 * t)
}

export function valueNoise(x, z) {
  const cellX = Math.floor(x)
  const cellZ = Math.floor(z)
  const fx = smoothstep(0, 1, x - cellX)
  const fz = smoothstep(0, 1, z - cellZ)
  const top = lattice(cellX, cellZ) * (1 - fx) + lattice(cellX + 1, cellZ) * fx
  const bottom = lattice(cellX, cellZ + 1) * (1 - fx) + lattice(cellX + 1, cellZ + 1) * fx
  return top * (1 - fz) + bottom * fz
}

export function layeredNoise(x, z) {
  return (valueNoise(x, z) + valueNoise(x * 2.1, z * 2.1) * 0.5 + valueNoise(x * 4.3, z * 4.3) * 0.25) / 1.75
}
