import { useEffect, useRef } from 'react'
import useStore from '../../store'
import quality from '../../data/quality.json'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { lightingAt, sunDirection, moonDirection } from '../world/timeOfDay'
import { timeStore } from '../world/timeStore'
import { atmosphere, waterSky } from '../world/atmosphere'
import { smoothstep } from '../world/noise'
import light from '../config/light.json'
import time from '../config/time.json'

const away = new THREE.Vector3()

// Sun by day, moon by night: the lights, the fog and the sky all follow the clock.
export default function Lighting() {
  const level = useStore((s) => s.quality)
  const mapSize = quality.levels[level].shadowMap
  const sun = useRef()
  const moon = useRef()
  const ambient = useRef()
  const hemisphere = useRef()

  // A new size needs a new shadow map.
  useEffect(() => {
    sun.current.shadow.map?.dispose()
    sun.current.shadow.map = null
  }, [mapSize])

  useFrame(({ scene, clock }) => {
    const hour = timeStore.hour
    const now = lightingAt(hour)
    const up = sunDirection(hour)
    const moonUp = moonDirection(hour)

    // A sun on the horizon would cast shadows for miles, so its light is lifted a little.
    sun.current.position.copy(away.copy(up).setY(Math.max(up.y, 0.15)).normalize().multiplyScalar(light.sunDistance))
    sun.current.color.copy(now.sunColor)
    sun.current.intensity = now.sun * smoothstep(-0.06, 0.18, up.y)

    moon.current.position.copy(away.copy(moonUp).setY(Math.max(moonUp.y, 0.35)).normalize().multiplyScalar(light.sunDistance))
    moon.current.intensity = now.moon * smoothstep(-0.1, 0.15, moonUp.y)

    ambient.current.intensity = now.ambient
    hemisphere.current.color.copy(now.hemiSky)
    hemisphere.current.groundColor.copy(now.hemiGround)
    hemisphere.current.intensity = now.hemi

    scene.fog.color.copy(now.horizon)
    scene.fog.far = light.fog.far + (light.fog.nightFar - light.fog.far) * now.dark

    atmosphere.time.value = clock.elapsedTime
    atmosphere.zenith.value.copy(now.zenith)
    atmosphere.horizon.value.copy(now.horizon)
    atmosphere.glow.value.copy(now.sunColor)
    atmosphere.cloud.value.copy(now.cloud)
    atmosphere.sun.value.copy(up)
    atmosphere.moon.value.copy(moonUp)
    atmosphere.stars.value = now.stars
    // Fewer clouds after dark, so the stars and the moon get through.
    atmosphere.cover.value = light.sky.cloudCover + now.dark * light.sky.nightClearing
    atmosphere.dark.value = now.dark
    // The lake mirrors a mix of the horizon and the sky overhead, so a red sunset does not paint it orange.
    waterSky.value.copy(now.zenith).lerp(now.horizon, 0.45).multiplyScalar(0.6 + 0.4 * (1 - now.dark))
  })

  return (
    <>
      <ambientLight ref={ambient} />
      <directionalLight
        ref={sun}
        castShadow
        shadow-mapSize-width={mapSize}
        shadow-mapSize-height={mapSize}
        shadow-camera-far={light.shadow.far}
        shadow-camera-left={-light.shadow.reach}
        shadow-camera-right={light.shadow.reach}
        shadow-camera-top={light.shadow.reach}
        shadow-camera-bottom={-light.shadow.reach}
        shadow-bias={light.shadow.bias}
        shadow-normalBias={light.shadow.normalBias}
      />
      <directionalLight ref={moon} color={time.moon.color} />
      <hemisphereLight ref={hemisphere} />
    </>
  )
}
