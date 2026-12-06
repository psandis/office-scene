import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { tint } from './plantShapes'
import { seededRandom } from './noise'

// A round leaf with the slit a water lily has.
export function createPad() {
  const leaf = new THREE.CircleGeometry(1, 18, 0.28, Math.PI * 2 - 0.56).rotateX(-Math.PI / 2)
  return tint(leaf, '#ffffff', 0)
}

export function createLily() {
  const petals = [
    { count: 8, lean: 1.15, length: 0.22, lift: 0.04 },
    { count: 6, lean: 0.65, length: 0.19, lift: 0.07 },
  ].flatMap((ring) =>
    Array.from({ length: ring.count }, (_, i) => {
      const petal = new THREE.ConeGeometry(0.055, ring.length, 4)
      petal.scale(1, 1, 0.45)
      petal.translate(0, ring.length / 2, 0)
      petal.rotateX(ring.lean)
      petal.rotateY((i / ring.count) * Math.PI * 2 + ring.lean)
      petal.translate(0, ring.lift, 0)
      return tint(petal, '#ffffff', 0.15)
    })
  )
  return mergeGeometries(petals)
}

export function createLilyHeart() {
  return tint(new THREE.SphereGeometry(0.055, 8, 6).translate(0, 0.11, 0), '#f2b530', 0.2)
}

// A few stalks and two cattail heads.
export function createReed(seed) {
  const rand = seededRandom(seed)
  const parts = []
  for (let i = 0; i < 5; i++) {
    const height = 0.9 + rand() * 0.7
    const blade = new THREE.ConeGeometry(0.028, height, 4).translate(0, height / 2, 0)
    blade.rotateZ((rand() - 0.5) * 0.35)
    blade.rotateX((rand() - 0.5) * 0.35)
    blade.translate((rand() - 0.5) * 0.3, 0, (rand() - 0.5) * 0.3)
    parts.push(tint(blade, '#ffffff', 0.35))
  }
  const stalks = mergeGeometries(parts)

  const heads = [0, 1].map((i) => {
    const x = (i - 0.5) * 0.18
    const top = 1.35 + i * 0.22
    return mergeGeometries([
      tint(new THREE.CylinderGeometry(0.012, 0.016, top, 5).translate(x, top / 2, 0), '#7c8a3e', 0.2),
      tint(new THREE.CapsuleGeometry(0.045, 0.2, 3, 8).translate(x, top + 0.1, 0), '#5a3a22', 0.25),
    ])
  })
  return { stalks, heads: mergeGeometries(heads) }
}

export function createDuck(bodyColor, headColor) {
  const ball = (radius, x, y, z, sx, sy, sz, color) =>
    tint(new THREE.SphereGeometry(radius, 14, 10).scale(sx, sy, sz).translate(x, y, z), color, 0.3)
  return mergeGeometries([
    ball(0.28, 0, 0.1, 0, 0.85, 0.65, 1.35, bodyColor),
    ball(0.14, 0, 0.17, -0.36, 0.7, 0.5, 1.2, bodyColor),
    tint(new THREE.CylinderGeometry(0.065, 0.085, 0.22, 8).rotateX(0.35).translate(0, 0.3, 0.27), headColor, 0.2),
    ball(0.12, 0, 0.43, 0.33, 0.9, 0.95, 1.05, headColor),
    tint(new THREE.ConeGeometry(0.045, 0.14, 8).scale(1, 1, 0.55).rotateX(Math.PI / 2).translate(0, 0.41, 0.49), '#e8962a', 0.2),
    ball(0.018, 0.085, 0.47, 0.39, 1, 1, 1, '#14120f'),
    ball(0.018, -0.085, 0.47, 0.39, 1, 1, 1, '#14120f'),
  ])
}
