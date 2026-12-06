import { useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import SceneObject from './SceneObject'
import layout from '../data/layout.json'

export const furnitureUrl = (file) => `${import.meta.env.BASE_URL}models/kenney/${file}.glb`

// A piece from the furniture kit. All pieces share one scale, so their proportions agree.
export default function Furniture({ id, file, scale = 1, rotation, introDelay = 0, interactive = false, ...props }) {
  const { scene } = useGLTF(furnitureUrl(file))
  const cloned = useMemo(() => scene.clone(true), [scene])
  return (
    <SceneObject id={id} interactive={interactive} idleAnimation="none" introDelay={introDelay} rotation={rotation} {...props}>
      <primitive object={cloned} scale={layout.unit * scale} />
    </SceneObject>
  )
}
