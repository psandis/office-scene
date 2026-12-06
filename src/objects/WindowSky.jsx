import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { CanvasTexture, SRGBColorSpace } from 'three'
import { daylight } from '../world/skyState'
import light from '../data/light.json'

const { window: opening } = light
const { sky } = opening

// Stars stay where they are from night to night, so they are placed once.
const stars = Array.from({ length: sky.stars }, (_, i) => {
  const x = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1
  const y = Math.abs(Math.sin(i * 78.233) * 43758.5453) % 1
  return { x, y: y * 0.85, size: 0.8 + ((i * 7) % 3) * 0.5 }
})

function paint(context) {
  const gradient = context.createLinearGradient(0, 0, 0, sky.height)
  gradient.addColorStop(0, `#${daylight.skyTop.getHexString()}`)
  gradient.addColorStop(1, `#${daylight.skyBottom.getHexString()}`)
  context.fillStyle = gradient
  context.fillRect(0, 0, sky.width, sky.height)
  if (daylight.stars > 0.02) {
    context.fillStyle = `rgba(255, 255, 255, ${daylight.stars})`
    for (const star of stars) context.fillRect(star.x * sky.width, star.y * sky.height, star.size, star.size)
  }
}

// The view through the window: a sky that follows the clock, with stars after dark.
export function WindowSky() {
  const lastHour = useRef(-1)
  const { canvas, texture } = useMemo(() => {
    const element = document.createElement('canvas')
    element.width = sky.width
    element.height = sky.height
    const picture = new CanvasTexture(element)
    picture.colorSpace = SRGBColorSpace
    return { canvas: element, texture: picture }
  }, [])

  useFrame(() => {
    // Repainting a few times per game hour is plenty for a sky.
    if (Math.abs(daylight.hour - lastHour.current) < sky.redrawEvery && lastHour.current >= 0) return
    lastHour.current = daylight.hour
    paint(canvas.getContext('2d'))
    texture.needsUpdate = true
  })

  return (
    <mesh position={[0, 0, -opening.behind]}>
      <planeGeometry args={[opening.width, opening.height]} />
      <meshBasicMaterial map={texture} toneMapped={false} />
    </mesh>
  )
}

// The light the window lets in: bright and blue by day, a pale glow from the moon by night.
export function WindowLight({ position }) {
  const ref = useRef()

  useFrame(() => {
    ref.current.intensity = opening.lightNight + (opening.lightDay - opening.lightNight) * (1 - daylight.dark)
    ref.current.color.copy(daylight.skyBottom)
  })

  return <pointLight ref={ref} position={position} distance={4} />
}
