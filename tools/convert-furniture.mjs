// Turns Kenney Furniture Kit OBJ models into small GLB files, centred on the floor.
// Usage: node tools/convert-furniture.mjs <models folder> <output folder> name [name...]
import fs from 'node:fs'
import path from 'node:path'
import { Document, NodeIO } from '@gltf-transform/core'

const [source, output, ...names] = process.argv.slice(2)
if (!source || !output || !names.length) {
  console.error('Usage: node tools/convert-furniture.mjs <models folder> <output folder> name [name...]')
  process.exit(1)
}

const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)

function readColors(file) {
  const colors = {}
  let current = null
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const [key, ...rest] = line.trim().split(/\s+/)
    if (key === 'newmtl') current = rest.join(' ')
    else if (key === 'Kd' && current) colors[current] = rest.slice(0, 3).map(Number)
  }
  return colors
}

function readObject(file) {
  const positions = []
  const normals = []
  const groups = new Map()
  let material = 'default'
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const [key, ...rest] = line.trim().split(/\s+/)
    if (key === 'v') positions.push(rest.slice(0, 3).map(Number))
    else if (key === 'vn') normals.push(rest.slice(0, 3).map(Number))
    else if (key === 'usemtl') material = rest.join(' ')
    else if (key === 'f') {
      const corners = rest.map((part) => {
        const [v, , n] = part.split('/')
        return { v: Number(v) - 1, n: n ? Number(n) - 1 : -1 }
      })
      if (!groups.has(material)) groups.set(material, [])
      for (let i = 1; i < corners.length - 1; i++) groups.get(material).push(corners[0], corners[i], corners[i + 1])
    }
  }
  return { positions, normals, groups }
}

function faceNormal(a, b, c) {
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
  const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
  const length = Math.hypot(...n) || 1
  return n.map((x) => x / length)
}

const sizes = {}
fs.mkdirSync(output, { recursive: true })

for (const name of names) {
  const { positions, normals, groups } = readObject(path.join(source, `${name}.obj`))
  const colors = readColors(path.join(source, `${name}.mtl`))

  const min = [Infinity, Infinity, Infinity]
  const max = [-Infinity, -Infinity, -Infinity]
  for (const p of positions) p.forEach((value, i) => { min[i] = Math.min(min[i], value); max[i] = Math.max(max[i], value) })
  // Centred on x and z, standing on y = 0.
  const shift = [-(min[0] + max[0]) / 2, -min[1], -(min[2] + max[2]) / 2]

  const doc = new Document()
  const buffer = doc.createBuffer()
  const mesh = doc.createMesh(name)
  for (const [material, corners] of groups) {
    const data = new Float32Array(corners.length * 3)
    const normal = new Float32Array(corners.length * 3)
    corners.forEach((corner, i) => {
      const p = positions[corner.v]
      data.set([p[0] + shift[0], p[1] + shift[1], p[2] + shift[2]], i * 3)
    })
    for (let i = 0; i < corners.length; i += 3) {
      // Flat shading: one normal per triangle gives the faceted look of the kit.
      const n = faceNormal(positions[corners[i].v], positions[corners[i + 1].v], positions[corners[i + 2].v])
      for (let k = 0; k < 3; k++) normal.set(n, (i + k) * 3)
    }
    const kd = colors[material] ?? [0.8, 0.8, 0.8]
    const mat = doc.createMaterial(material).setBaseColorFactor([...kd.map(toLinear), 1]).setMetallicFactor(0).setRoughnessFactor(0.85)
    const primitive = doc.createPrimitive()
      .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(data).setBuffer(buffer))
      .setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(normal).setBuffer(buffer))
      .setMaterial(mat)
    mesh.addPrimitive(primitive)
  }
  doc.createScene().addChild(doc.createNode(name).setMesh(mesh))
  await new NodeIO().write(path.join(output, `${name}.glb`), doc)
  sizes[name] = { width: +(max[0] - min[0]).toFixed(3), height: +(max[1] - min[1]).toFixed(3), depth: +(max[2] - min[2]).toFixed(3) }
}

console.log(JSON.stringify(sizes, null, 1))
