import { useMemo } from 'react'
import { CanvasTexture } from 'three'
import light from '../data/light.json'

const { ground } = light

// A soft dark patch under the room that fades out in every direction, so the room rests on its
// backdrop instead of floating. It is drawn once as a picture, with no edges to be seen.
function createFade() {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext('2d')
  const gradient = context.createRadialGradient(size / 2, size / 2, size * ground.core, size / 2, size / 2, size / 2)
  gradient.addColorStop(0, 'rgba(0, 0, 0, 1)')
  gradient.addColorStop(1, 'rgba(0, 0, 0, 0)')
  context.fillStyle = gradient
  context.fillRect(0, 0, size, size)
  return new CanvasTexture(canvas)
}

export default function GroundShadow() {
  const fade = useMemo(() => createFade(), [])

  return (
    <mesh position={[0, ground.y, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[ground.width, ground.depth, 1]} renderOrder={-1}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial map={fade} transparent opacity={ground.opacity} depthWrite={false} toneMapped={false} />
    </mesh>
  )
}
