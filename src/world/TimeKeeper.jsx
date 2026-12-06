import { useFrame } from '@react-three/fiber'
import useStore from '../store'
import { timeStore } from './timeStore'

// Lets the day pass once the visitor is in the room.
export default function TimeKeeper() {
  const stage = useStore((s) => s.introStage)

  useFrame((_, delta) => {
    if (stage === 'explore') timeStore.advance(Math.min(delta, 0.1))
  })

  return null
}
