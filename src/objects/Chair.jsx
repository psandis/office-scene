import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import Furniture from './Furniture'
import { crew } from '../world/crew'
import people from '../data/people.json'

// The chair stands tucked under the desk while he works, and is rolled out for him to sit down and stand up.
export default function Chair(props) {
  const group = useRef()
  useFrame(() => {
    group.current.position.z = -people.worker.chair.tuckDistance * (1 - crew.worker.tuck)
  })
  return (
    <group ref={group}>
      <Furniture id="chair" {...props} />
    </group>
  )
}
