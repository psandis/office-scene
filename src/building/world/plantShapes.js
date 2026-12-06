// Builds the trees, bushes and rocks out of simple solids, each as one geometry.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { seededRandom, valueNoise } from './noise'

// Pushes the surface in and out so that no solid looks machine made.
function roughen(geometry, amount, scale) {
  const positions = geometry.attributes.position
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i)
    const y = positions.getY(i)
    const z = positions.getZ(i)
    // Depends only on the point, so shared corners move together and leave no gaps.
    const push = 1 + (valueNoise(x * scale + y * 3.1, z * scale - y * 1.7) - 0.5) * amount
    positions.setXYZ(i, x * push, y + (push - 1) * 0.2, z * push)
  }
  return geometry
}

// Gives a solid one colour that darkens towards its underside.
export function tint(geometry, hex, shade = 0.35) {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry
  flat.deleteAttribute('uv')
  flat.computeVertexNormals()
  flat.computeBoundingBox()
  const { min, max } = flat.boundingBox
  const positions = flat.attributes.position
  const colors = new Float32Array(positions.count * 3)
  const base = new THREE.Color(hex)
  const color = new THREE.Color()
  for (let i = 0; i < positions.count; i++) {
    const up = (positions.getY(i) - min.y) / (max.y - min.y || 1)
    color.copy(base).multiplyScalar(1 - shade + shade * 1.6 * up).toArray(colors, i * 3)
  }
  flat.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  return flat
}

export function createSpruce() {
  const trunk = tint(new THREE.CylinderGeometry(0.09, 0.2, 1.8, 7).translate(0, 0.8, 0), '#4d3524')
  const tiers = [0, 1, 2, 3, 4].map((tier) => {
    const radius = 1.35 - tier * 0.23
    const cone = new THREE.ConeGeometry(radius, 1.25 - tier * 0.07, 13, 3, true)
    cone.rotateY(tier * 1.3)
    cone.translate(0, 1.5 + tier * 0.68, 0)
    return tint(roughen(cone, 0.5, 3.5), '#ffffff', 0.45)
  })
  return { wood: trunk, leaves: mergeGeometries(tiers) }
}

export function createBirch(seed) {
  const rand = seededRandom(seed)
  const trunk = tint(new THREE.CylinderGeometry(0.07, 0.14, 3.2, 7).translate(0, 1.5, 0), '#e4e0d3', 0.2)
  const marks = [0.7, 1.35, 2.05].map((height) =>
    tint(new THREE.CylinderGeometry(0.126, 0.128, 0.09, 7).translate(0, height, 0), '#3a352e', 0)
  )
  const crown = Array.from({ length: 9 }, () => {
    const blob = new THREE.IcosahedronGeometry(0.42 + rand() * 0.35, 1)
    blob.translate((rand() - 0.5) * 1.3, 2.7 + rand() * 1.5, (rand() - 0.5) * 1.3)
    return tint(roughen(blob, 0.55, 4), '#ffffff', 0.3)
  })
  return { wood: mergeGeometries([trunk, ...marks]), leaves: mergeGeometries(crown) }
}

export function createBush(seed) {
  const rand = seededRandom(seed)
  const blobs = Array.from({ length: 5 }, () => {
    const blob = new THREE.IcosahedronGeometry(0.26 + rand() * 0.2, 1)
    blob.translate((rand() - 0.5) * 0.7, 0.18 + rand() * 0.22, (rand() - 0.5) * 0.7)
    return tint(roughen(blob, 0.6, 6), '#ffffff', 0.4)
  })
  return mergeGeometries(blobs)
}

export function createRock() {
  return tint(roughen(new THREE.IcosahedronGeometry(0.5, 1), 0.8, 3).scale(1.2, 0.7, 1), '#ffffff', 0.35)
}

// A flower head of five petals round a middle, on a stem; the head takes its colour from the copy.
export function createFlower() {
  const petals = Array.from({ length: 5 }, (_, i) => {
    const angle = (i / 5) * Math.PI * 2
    return new THREE.SphereGeometry(0.052, 6, 5).scale(1, 0.45, 1.25).rotateY(-angle).translate(Math.sin(angle) * 0.07, 0.4, Math.cos(angle) * 0.07)
  })
  return tint(mergeGeometries(petals), '#ffffff', 0.1)
}

export function createStem() {
  const stem = tint(new THREE.CylinderGeometry(0.011, 0.016, 0.4, 5).translate(0, 0.2, 0), '#4f7f2f', 0.3)
  const leaf = (side, height) =>
    tint(new THREE.ConeGeometry(0.035, 0.2, 4).scale(1, 1, 0.3).rotateZ(side * 1.0).translate(side * 0.07, height, 0), '#5f9a3a', 0.2)
  return mergeGeometries([stem, leaf(1, 0.1), leaf(-1, 0.17)])
}

// The yellow heart that sits in the middle of every flower.
export function createFlowerHeart() {
  return tint(new THREE.SphereGeometry(0.04, 7, 5).translate(0, 0.42, 0), '#f6c936', 0.1)
}
