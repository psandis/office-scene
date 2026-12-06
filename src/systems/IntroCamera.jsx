import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import useStore from '../store'
import { cameraControlsRef, resetCamera } from './CameraRig'
import { defaultView } from './cameraView'
import { orbitView, createFlight } from './flight'

// Moves the camera until the visitor is exploring.
export default function IntroCamera() {
  const stage = useStore((s) => s.introStage)
  const setIntroStage = useStore((s) => s.setIntroStage)
  const { camera, size } = useThree()
  const glideRef = useRef(null)
  const timeRef = useRef(0)
  const lookRef = useRef(orbitView(0).look)

  // The visitor's own controls wake up only once the intro is over. If it was skipped part of the
  // way, the camera glides on to the everyday view instead of stopping where it was.
  useEffect(() => {
    const controls = cameraControlsRef.current
    if (!controls) return
    controls.enabled = stage === 'explore'
    if (stage === 'explore') resetCamera(size.width / size.height)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage])

  useFrame((_, delta) => {
    const controls = cameraControlsRef.current
    if (!controls || stage === 'explore') {
      glideRef.current = null
      return
    }
    const dt = Math.min(delta, 0.05)
    let view

    if (stage === 'flight') {
      if (!glideRef.current) {
        const end = defaultView(size.width / size.height)
        glideRef.current = { glide: createFlight(camera.position, lookRef.current, end), time: 0 }
      }
      glideRef.current.time += dt
      view = glideRef.current.glide(glideRef.current.time)
      if (view.done) setIntroStage('explore')
    } else {
      glideRef.current = null
      timeRef.current += dt
      view = orbitView(timeRef.current)
      lookRef.current = view.look
    }

    controls.setLookAt(view.eye.x, view.eye.y, view.eye.z, view.look.x, view.look.y, view.look.z, false)
  })

  return null
}
