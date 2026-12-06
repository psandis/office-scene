import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { daylight } from '../world/skyState'

const positions = [[-1, -0.8], [1, -0.8], [-1, 0.4], [1, 0.4]]
const LIGHT = 0.15
const GLOW = 0.3

// The ceiling lights come on for the working day and go off when everyone has left.
export default function CeilingLights({ ceilingHeight = 2.7 }) {
  const lights = useRef([])
  const panels = useRef([])

  useFrame(() => {
    lights.current.forEach((light) => light && (light.intensity = LIGHT * daylight.lights))
    panels.current.forEach((panel) => panel && (panel.emissiveIntensity = GLOW * daylight.lights))
  })

  return (
    <group>
      {positions.map(([x, z], i) => (
        <group key={i} position={[x, ceilingHeight - 0.01, z]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.001, 8]} />
            <meshStandardMaterial ref={(material) => { panels.current[i] = material }} emissive="#fff5e6" emissiveIntensity={GLOW} side={2} />
          </mesh>
          <pointLight
            ref={(light) => { lights.current[i] = light }}
            position={[0, -0.05, 0]}
            intensity={LIGHT}
            color="#fff5e6"
            distance={2.5}
            decay={2}
          />
        </group>
      ))}
    </group>
  )
}
