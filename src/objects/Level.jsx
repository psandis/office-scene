import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { crew } from '../world/crew'
import layout from '../data/layout.json'
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three'
import { WindowSky, WindowLight } from './WindowSky'

const wallColor = '#e8e0d4'

// 1 unit = 1 meter. Room: 4m wide, 3m deep, 2.7m tall
const W = 4
const D = 3
const H = 2.7
const T = 0.02 // wall thickness

function createCarpetTexture() {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')

  // Base carpet color — warm dark grey
  ctx.fillStyle = '#4a4a52'
  ctx.fillRect(0, 0, size, size)

  // Add subtle fiber noise
  for (let y = 0; y < size; y += 2) {
    for (let x = 0; x < size; x += 2) {
      const r = Math.random()
      if (r > 0.5) {
        const shade = 68 + Math.floor(Math.random() * 20)
        ctx.fillStyle = `rgb(${shade},${shade},${shade + 6})`
        ctx.fillRect(x, y, 2, 2)
      }
    }
  }

  // Subtle grid pattern (like carpet tiles)
  ctx.strokeStyle = 'rgba(60,60,68,0.4)'
  ctx.lineWidth = 1
  const tileSize = size / 4
  for (let i = 0; i <= 4; i++) {
    ctx.beginPath()
    ctx.moveTo(i * tileSize, 0)
    ctx.lineTo(i * tileSize, size)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(0, i * tileSize)
    ctx.lineTo(size, i * tileSize)
    ctx.stroke()
  }

  const tex = new CanvasTexture(canvas)
  tex.wrapS = RepeatWrapping
  tex.wrapT = RepeatWrapping
  tex.repeat.set(4, 3)
  tex.colorSpace = SRGBColorSpace
  return tex
}

// A lit strip of corridor behind the door, so that people have somewhere to go. Its surfaces face
// inward only, and it is not drawn when the camera is outside the right wall.
const door = layout.items.doorway.position

// How far the door is open: it opens as the person comes near and closes behind him.
export const doorState = { open: 0 }

function Door() {
  const hinge = useRef()
  useFrame((_, delta) => {
    const w = crew.worker
    const near = w.visible && Math.hypot(w.x - door[0], w.z - door[2]) < 1.5
    doorState.open += ((near ? 1 : 0) - doorState.open) * Math.min(1, delta * 4)
    hinge.current.rotation.y = -1.7 * doorState.open
  })
  return (
    <group ref={hinge} position={[door[0] + 0.02, 0, door[2] + 0.5]}>
      <mesh position={[0, 1.02, -0.5]} castShadow receiveShadow>
        <boxGeometry args={[0.04, 2.04, 0.98]} />
        <meshStandardMaterial color="#c9b79c" roughness={0.7} />
      </mesh>
      <mesh position={[0.03, 1.0, -0.88]}>
        <boxGeometry args={[0.04, 0.04, 0.1]} />
        <meshStandardMaterial color="#8a8f98" metalness={0.6} roughness={0.3} />
      </mesh>
    </group>
  )
}

function Corridor() {
  const group = useRef()
  useFrame(({ camera }) => {
    group.current.visible = doorState.open > 0.05 && camera.position.x < W / 2
  })
  const wall = (position, rotation, size, color) => (
    <mesh position={position} rotation={rotation} receiveShadow>
      <planeGeometry args={size} />
      <meshStandardMaterial color={color} roughness={0.9} />
    </mesh>
  )
  const shade = '#d9d2c6'
  return (
    <group ref={group} position={[W / 2, 0, 0]}>
      {wall([0.8, 0, 0.8], [-Math.PI / 2, 0, 0], [1.6, 2.2], '#9a958c')}
      {wall([1.6, H / 2, 0.8], [0, -Math.PI / 2, 0], [2.2, H], shade)}
      {wall([0.8, H / 2, -0.3], [0, 0, 0], [1.6, H], shade)}
      {wall([0.8, H / 2, 1.9], [0, Math.PI, 0], [1.6, H], shade)}
      {wall([0.8, H, 0.8], [Math.PI / 2, 0, 0], [1.6, 2.2], '#e8e4de')}
      <pointLight position={[0.8, 2.4, 0.8]} intensity={2.2} distance={4} color="#fff1d6" />
    </group>
  )
}

export default function Level() {
  const carpetTex = useMemo(() => createCarpetTexture(), [])

  return (
    <group>
      {/* Floor — box with thickness, interior face at y=0 */}
      <mesh position={[0, -T / 2, -T / 2]} receiveShadow>
        <boxGeometry args={[W + 2 * T, T, D + T]} />
        <meshStandardMaterial map={carpetTex} roughness={0.95} />
      </mesh>

      {/* Back wall — split into 4 sections around window opening */}
      {/* Window opening: x[-1.4, -0.2] y[0.785, 2.185] */}
      {/* Left section */}
      <mesh position={[-1.71, H / 2, -D / 2 - T / 2]} receiveShadow>
        <boxGeometry args={[0.62, H, T]} />
        <meshStandardMaterial color={wallColor} />
      </mesh>
      {/* Right section */}
      <mesh position={[0.91, H / 2, -D / 2 - T / 2]} receiveShadow>
        <boxGeometry args={[2.22, H, T]} />
        <meshStandardMaterial color={wallColor} />
      </mesh>
      {/* Top section (above window) */}
      <mesh position={[-0.8, 2.4425, -D / 2 - T / 2]} receiveShadow>
        <boxGeometry args={[1.2, 0.515, T]} />
        <meshStandardMaterial color={wallColor} />
      </mesh>
      {/* Bottom section (below window) */}
      <mesh position={[-0.8, 0.3925, -D / 2 - T / 2]} receiveShadow>
        <boxGeometry args={[1.2, 0.785, T]} />
        <meshStandardMaterial color={wallColor} />
      </mesh>

      {/* Left wall */}
      <mesh position={[-W / 2 - T / 2, H / 2, 0]} receiveShadow>
        <boxGeometry args={[T, H, D]} />
        <meshStandardMaterial color={wallColor} />
      </mesh>

      {/* Right wall, with a door at z 0.3 to 1.3 that leads to the corridor */}
      <mesh position={[W / 2 + T / 2, H / 2, -0.6]} receiveShadow>
        <boxGeometry args={[T, H, 1.8]} />
        <meshStandardMaterial color={wallColor} />
      </mesh>
      <mesh position={[W / 2 + T / 2, 2.4, 0.8]} receiveShadow>
        <boxGeometry args={[T, 0.6, 1.0]} />
        <meshStandardMaterial color={wallColor} />
      </mesh>
      <mesh position={[W / 2 + T / 2, H / 2, 1.4]} receiveShadow>
        <boxGeometry args={[T, H, 0.2]} />
        <meshStandardMaterial color={wallColor} />
      </mesh>
      {/* Door frame */}
      {[[0.3, 1.05, 0.06, 2.1], [1.3, 1.05, 0.06, 2.1]].map(([z, y, w, h]) => (
        <mesh key={z} position={[W / 2 + 0.03, y, z]}>
          <boxGeometry args={[0.07, h, w]} />
          <meshStandardMaterial color="#bdb5a8" />
        </mesh>
      ))}
      <mesh position={[W / 2 + 0.03, 2.1, 0.8]}>
        <boxGeometry args={[0.07, 0.06, 1.1]} />
        <meshStandardMaterial color="#bdb5a8" />
      </mesh>

      {/* The corridor behind the door */}
      <Door />
      <Corridor />

      {/* Ceiling */}
      <mesh position={[0, H + T / 2, -T / 2]}>
        <boxGeometry args={[W + 2 * T, T, D + T]} />
        <meshStandardMaterial color="#e8e4de" />
      </mesh>

      {/* Window on back wall */}
      <group position={[-0.8, H * 0.55, -D / 2 + 0.01]}>
        {/* The sky outside, following the clock */}
        <WindowSky />
        {/* Window glass */}
        <mesh>
          <planeGeometry args={[1.2, 1.4]} />
          <meshPhysicalMaterial
            color="#87ceeb"
            emissive="#87ceeb"
            emissiveIntensity={0.3}
            transparent
            opacity={0.4}
            transmission={0.6}
            roughness={0.05}
            metalness={0.1}
            side={2}
          />
        </mesh>
        {/* Horizontal divider */}
        <mesh position={[0, 0, 0.005]}>
          <boxGeometry args={[1.2, 0.03, 0.02]} />
          <meshStandardMaterial color="#d4d0c8" />
        </mesh>
        {/* Vertical divider */}
        <mesh position={[0, 0, 0.005]}>
          <boxGeometry args={[0.03, 1.4, 0.02]} />
          <meshStandardMaterial color="#d4d0c8" />
        </mesh>
        {/* Frame */}
        <mesh position={[0, 0.715, 0.005]}>
          <boxGeometry args={[1.28, 0.05, 0.03]} />
          <meshStandardMaterial color="#d4d0c8" />
        </mesh>
        <mesh position={[0, -0.715, 0.005]}>
          <boxGeometry args={[1.28, 0.05, 0.03]} />
          <meshStandardMaterial color="#d4d0c8" />
        </mesh>
        <mesh position={[-0.615, 0, 0.005]}>
          <boxGeometry args={[0.05, 1.48, 0.03]} />
          <meshStandardMaterial color="#d4d0c8" />
        </mesh>
        <mesh position={[0.615, 0, 0.005]}>
          <boxGeometry args={[0.05, 1.48, 0.03]} />
          <meshStandardMaterial color="#d4d0c8" />
        </mesh>
        {/* Sill */}
        <mesh position={[0, -0.74, 0.04]}>
          <boxGeometry args={[1.4, 0.04, 0.1]} />
          <meshStandardMaterial color="#d4d0c8" />
        </mesh>
      </group>

      {/* Window light casting into room */}
      <WindowLight position={[-0.8, H * 0.55, -D / 2 + 0.3]} />

      {/* Baseboards */}
      <mesh position={[0, 0.05, -D / 2 + 0.01]}>
        <boxGeometry args={[W, 0.1, 0.02]} />
        <meshStandardMaterial color="#bdb5a8" />
      </mesh>
      <mesh position={[-W / 2 + 0.01, 0.05, 0]}>
        <boxGeometry args={[0.02, 0.1, D]} />
        <meshStandardMaterial color="#bdb5a8" />
      </mesh>
      <mesh position={[W / 2 - 0.01, 0.05, 0]}>
        <boxGeometry args={[0.02, 0.1, D]} />
        <meshStandardMaterial color="#bdb5a8" />
      </mesh>
    </group>
  )
}
