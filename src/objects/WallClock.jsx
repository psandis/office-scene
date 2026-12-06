import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import SceneObject from './SceneObject'
import { timeStore } from '../world/timeStore'
import { clockAngles } from '../world/timeOfDay'

const RADIUS = 0.17
const marks = Array.from({ length: 12 }, (_, i) => (i / 12) * Math.PI * 2)

// A round wall clock that shows the time of day the room is living in.
export default function WallClock({ position, rotation }) {
  const hourHand = useRef()
  const minuteHand = useRef()

  useFrame(() => {
    const angles = clockAngles(timeStore.hour)
    hourHand.current.rotation.z = -angles.hour
    minuteHand.current.rotation.z = -angles.minute
  })

  return (
    <SceneObject id="wall-clock" interactive={false} position={position} rotation={rotation} introDelay={1100}>
      <group rotation={[Math.PI / 2, 0, 0]}>
        <mesh>
          <cylinderGeometry args={[RADIUS, RADIUS, 0.03, 40]} />
          <meshStandardMaterial color="#f4f1ea" roughness={0.6} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[RADIUS, 0.012, 10, 40]} />
          <meshStandardMaterial color="#2c2f38" roughness={0.4} metalness={0.3} />
        </mesh>
        <group rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
          {marks.map((angle, i) => (
            <mesh key={i} position={[Math.sin(angle) * (RADIUS - 0.03), Math.cos(angle) * (RADIUS - 0.03), 0]} rotation={[0, 0, -angle]}>
              <boxGeometry args={[i % 3 === 0 ? 0.012 : 0.007, i % 3 === 0 ? 0.03 : 0.018, 0.004]} />
              <meshStandardMaterial color="#2c2f38" />
            </mesh>
          ))}
          <group ref={hourHand}>
            <mesh position={[0, 0.04, 0.004]}>
              <boxGeometry args={[0.012, 0.085, 0.004]} />
              <meshStandardMaterial color="#1b1d24" />
            </mesh>
          </group>
          <group ref={minuteHand}>
            <mesh position={[0, 0.062, 0.008]}>
              <boxGeometry args={[0.008, 0.13, 0.004]} />
              <meshStandardMaterial color="#1b1d24" />
            </mesh>
          </group>
          <mesh position={[0, 0, 0.012]}>
            <cylinderGeometry args={[0.01, 0.01, 0.01, 12]} />
            <meshStandardMaterial color="#c64b4b" />
          </mesh>
        </group>
      </group>
    </SceneObject>
  )
}
