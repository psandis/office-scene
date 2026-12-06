import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { lightingAt, sunPosition, moonPosition } from './timeOfDay'
import { timeStore } from './timeStore'
import { daylight } from './skyState'
import light from '../data/light.json'
import time from '../data/time.json'

const { sun } = light
const { peak, minHeight } = time.path

const smoothstep = (from, to, value) => {
  const t = Math.max(0, Math.min(1, (value - from) / (to - from)))
  return t * t * (3 - 2 * t)
}

// Sun by day and moon by night, shining in through the window; the room's other lights follow the clock.
export default function DayLight() {
  const sunRef = useRef()
  const moonRef = useRef()
  const ambientRef = useRef()

  useFrame(({ scene }) => {
    const hour = timeStore.hour
    const now = lightingAt(hour)
    const sunAt = sunPosition(hour)
    const moonAt = moonPosition(hour)

    // A sun on the horizon would only skim the floor, so its light is lifted a little.
    sunRef.current.position.set(sunAt.x, Math.max(sunAt.y, minHeight), sunAt.z)
    sunRef.current.color.copy(now.sunColor)
    sunRef.current.intensity = now.sun * smoothstep(-0.05, 0.25, sunAt.y / peak)

    moonRef.current.position.set(moonAt.x, Math.max(moonAt.y, minHeight), moonAt.z)
    moonRef.current.intensity = now.moon * smoothstep(-0.05, 0.25, moonAt.y / peak)

    ambientRef.current.intensity = now.ambient
    scene.environmentIntensity = now.env

    daylight.hour = hour
    daylight.lights = now.lights
    daylight.glass = now.glass
    daylight.stars = now.stars
    daylight.dark = now.dark
    daylight.skyTop.copy(now.skyTop)
    daylight.skyBottom.copy(now.skyBottom)
  })

  return (
    <>
      <ambientLight ref={ambientRef} />
      <directionalLight
        ref={sunRef}
        castShadow
        shadow-mapSize-width={sun.mapSize}
        shadow-mapSize-height={sun.mapSize}
        shadow-camera-left={-sun.reach}
        shadow-camera-right={sun.reach}
        shadow-camera-top={sun.reach}
        shadow-camera-bottom={-sun.reach}
        shadow-camera-near={sun.near}
        shadow-camera-far={sun.far}
        shadow-bias={sun.bias}
        shadow-normalBias={sun.normalBias}
        shadow-radius={sun.radius}
      />
      <directionalLight ref={moonRef} color={time.moon.color} />
    </>
  )
}
