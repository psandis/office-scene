import { useEffect } from 'react'
import { CameraControls, PerspectiveCamera } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import { defaultView } from './cameraView'
import ui from '../data/ui.json'

export const cameraControlsRef = { current: null }

const { camera } = ui

// Brings the camera back to the opening view, gliding there.
export function resetCamera(aspect) {
  const controls = cameraControlsRef.current
  if (!controls) return
  const { position, target } = defaultView(aspect)
  controls.setLookAt(...position, ...target, true)
}

export default function CameraRig() {
  const aspect = useThree((state) => state.size.width / state.size.height)
  const { position, target } = defaultView(aspect)

  // The first view is set once, from the shape of the screen the visitor arrives with.
  useEffect(() => {
    cameraControlsRef.current?.setLookAt(...position, ...target, false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <>
      <CameraControls
        ref={(r) => { cameraControlsRef.current = r }}
        minPolarAngle={camera.minPolar}
        maxPolarAngle={camera.maxPolar}
        minDistance={camera.minDistance}
        maxDistance={camera.maxDistance}
        dollySpeed={1}
        truckSpeed={2}
        smoothTime={0.25}
      />
      <PerspectiveCamera makeDefault position={position} fov={camera.fov} />
    </>
  )
}
