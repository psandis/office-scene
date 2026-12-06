import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import lakeConfig from '../config/lake.json'
import pond from '../config/pond.json'
import { lilyPads, reeds, duckPosition } from '../world/pondLife'
import { createPad, createLily, createLilyHeart, createReed, createDuck } from '../world/pondShapes'
import { waveHeight, waveShader } from '../world/waves'
import { waterClock } from '../world/waterClock'

const lake = lakeConfig

// Lifts each copy with the wave under it.
function addFloating(shader) {
  shader.uniforms.time = waterClock
  shader.vertexShader = `uniform float time;\n${waveShader}\n${shader.vertexShader}`.replace(
    '#include <begin_vertex>',
    `#include <begin_vertex>
    transformed.y += waveHeight(instanceMatrix[3].xz, time) / length(instanceMatrix[1].xyz);`
  )
}

function addSway(shader) {
  shader.uniforms.time = waterClock
  shader.vertexShader = `uniform float time;\n${shader.vertexShader}`.replace(
    '#include <begin_vertex>',
    `#include <begin_vertex>
    float gust = sin(time * 1.4 + instanceMatrix[3].x * 0.6 + instanceMatrix[3].z * 0.4);
    transformed.x += gust * position.y * position.y * ${(pond.reeds.sway / 2).toFixed(3)};`
  )
}

function Copies({ geometry, items, motion }) {
  const ref = useRef()

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D()
    const color = new THREE.Color()
    items.forEach((item, i) => {
      dummy.position.set(item.x, item.y, item.z)
      dummy.rotation.set(0, item.turn, 0)
      dummy.scale.setScalar(item.scale)
      dummy.updateMatrix()
      ref.current.setMatrixAt(i, dummy.matrix)
      ref.current.setColorAt(i, color.set(item.color))
    })
    ref.current.instanceMatrix.needsUpdate = true
    ref.current.instanceColor.needsUpdate = true
    ref.current.computeBoundingSphere()
  }, [items])

  return (
    <instancedMesh ref={ref} args={[geometry, undefined, items.length]} receiveShadow>
      <meshStandardMaterial vertexColors roughness={0.7} side={THREE.DoubleSide} onBeforeCompile={motion} />
    </instancedMesh>
  )
}

function Duck({ duck }) {
  const ref = useRef()
  const geometry = useMemo(() => createDuck(duck.body, duck.head), [duck])

  useFrame((state) => {
    const time = state.clock.elapsedTime
    const here = duckPosition(duck, time)
    const next = duckPosition(duck, time + 0.5)
    ref.current.position.set(here.x, lake.level + waveHeight(here.x, here.z, time) - 0.02, here.z)
    ref.current.rotation.set(
      Math.sin(time * 2.3 + duck.start * 20) * 0.04,
      Math.atan2(next.x - here.x, next.z - here.z),
      Math.sin(time * 1.7 + duck.start * 9) * 0.05
    )
  })

  return (
    <mesh ref={ref} geometry={geometry} castShadow>
      <meshStandardMaterial vertexColors roughness={0.75} />
    </mesh>
  )
}

const choose = (list, pick) => list[Math.floor(pick * list.length) % list.length]

function arrange() {
  const pads = lilyPads()
  const flowers = pads.filter((pad) => pad.flower)
  const shore = reeds()
  const afloat = { y: lake.level + 0.015 }
  const lily = (pad) => ({ ...pad, ...afloat, scale: 0.8 + pad.size })

  return {
    pads: pads.map((pad) => ({ ...pad, ...afloat, scale: pad.size, color: choose(pond.pads.colors, pad.pick) })),
    lilies: flowers.map((pad) => ({ ...lily(pad), color: choose(pond.pads.flowerColors, (pad.pick * 7) % 1) })),
    hearts: flowers.map((pad) => ({ ...lily(pad), color: '#ffffff' })),
    stalks: shore.map((reed) => ({ ...reed, color: choose(pond.reeds.colors, reed.pick) })),
    heads: shore.filter((reed) => reed.pick < 0.4).map((reed) => ({ ...reed, color: '#ffffff' })),
  }
}

export default function Pond() {
  const shapes = useMemo(
    () => ({ pad: createPad(), lily: createLily(), heart: createLilyHeart(), reed: createReed(pond.seed + 2) }),
    []
  )
  const life = useMemo(() => arrange(), [])

  return (
    <group>
      <Copies geometry={shapes.pad} items={life.pads} motion={addFloating} />
      <Copies geometry={shapes.lily} items={life.lilies} motion={addFloating} />
      <Copies geometry={shapes.heart} items={life.hearts} motion={addFloating} />
      <Copies geometry={shapes.reed.stalks} items={life.stalks} motion={addSway} />
      <Copies geometry={shapes.reed.heads} items={life.heads} motion={addSway} />
      {pond.ducks.map((duck, i) => (
        <Duck key={i} duck={duck} />
      ))}
    </group>
  )
}
