import { ContactShadows, OrbitControls, SoftShadows } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { Suspense, useEffect, useRef } from 'react'
import { ACESFilmicToneMapping, NoToneMapping, Vector3 } from 'three'
import useStore from '../store'
import Building from './Building'
import { FLOOR_HEIGHT } from './buildingData'
import { positions } from './brain/registry'
import surroundings from './config/surroundings.json'
import building from './config/building.json'

const { camera: view, palette } = building

// From where the camera looks at a followed person: above and to the side, outside the walls of the floor.
const FOLLOW_VIEW = new Vector3(0.5, 0.85, -0.7).normalize().multiplyScalar(11)

// The camera stays above the ground, however the visitor turns it.
function KeepAboveGround() {
  const camera = useThree((s) => s.camera)
  useFrame(() => {
    if (camera.position.y < surroundings.cameraFloor) camera.position.y = surroundings.cameraFloor
  })
  return null
}

// Follows one person: the point the camera looks at moves with them and the camera keeps its way of looking, after
// first settling at a comfortable distance. The visitor may still turn and zoom around them.
function PersonCamera() {
  const controls = useThree((s) => s.controls)
  const camera = useThree((s) => s.camera)
  const followId = useStore((s) => s.followId)
  const settle = useRef(0)
  const target = useRef(new Vector3())

  useEffect(() => {
    settle.current = followId ? 1.5 : 0
  }, [followId])

  useFrame((_, delta) => {
    if (!followId || !controls) return
    const person = positions.get(followId)
    if (!person) return
    target.current.set(person.x, person.y + (person.sitting ? 0.9 : 1.1), person.z)
    const before = controls.target.clone()
    controls.target.lerp(target.current, Math.min(1, delta * 4))
    camera.position.add(controls.target.clone().sub(before))
    // The floor of the person is the one shown clearly; the others fade.
    const floor = Math.max(0, Math.min(building.dimensions.floorCount - 1, Math.round(person.y / building.dimensions.floorHeight)))
    const { buildingFloor, setBuildingFloor } = useStore.getState()
    if (buildingFloor !== floor) setBuildingFloor(floor)
    if (settle.current > 0) {
      settle.current -= delta
      const wanted = controls.target.clone().add(FOLLOW_VIEW)
      camera.position.lerp(wanted, Math.min(1, delta * 2.5))
    }
  })
  return null
}

// The whole building seen from outside, with light and fog of its own.
export default function BuildingScene() {
  const { gl, camera } = useThree()
  const floor = useStore((s) => s.buildingFloor)
  const stage = useStore((s) => s.introStage)
  const elevatorFloor = useStore((s) => s.elevatorFloor)
  const elevatorArrived = useStore((s) => s.elevatorArrived)
  const targetY = floor === null ? FLOOR_HEIGHT * 1.65 : floor * FLOOR_HEIGHT + 1.5

  // The room is drawn without tone mapping; the building was tuned with it. Put both back as they were.
  useEffect(() => {
    const before = { fov: camera.fov, near: camera.near, far: camera.far, position: camera.position.clone() }
    camera.fov = view.fov
    camera.near = 0.1
    camera.far = 180
    camera.position.set(...view.position)
    camera.updateProjectionMatrix()
    gl.toneMapping = ACESFilmicToneMapping
    gl.toneMappingExposure = 1.12
    return () => {
      Object.assign(camera, { fov: before.fov, near: before.near, far: before.far })
      camera.position.copy(before.position)
      camera.updateProjectionMatrix()
      gl.toneMapping = NoToneMapping
      gl.toneMappingExposure = 1
    }
  }, [camera, gl])

  return (
    <>
      <color attach="background" args={['#cfdce1']} />
      <fog attach="fog" args={['#cfdce1', 62, 120]} />
      <SoftShadows size={20} samples={18} focus={0.45} />
      <hemisphereLight args={['#edf8ff', '#765f4a', 1.35]} />
      <directionalLight
        castShadow
        position={[22, 32, 18]}
        intensity={2.65}
        color="#fff4d8"
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-28}
        shadow-camera-right={28}
        shadow-camera-top={28}
        shadow-camera-bottom={-28}
        shadow-bias={-0.0004}
        shadow-normalBias={0.04}
      />
      <Suspense fallback={null}>
        <Building inspectedFloor={floor} elevatorFloor={elevatorFloor} onElevatorArrive={elevatorArrived} />
        <ContactShadows position={[0, -0.02, 0]} scale={58} opacity={0.32} blur={3.2} far={28} color="#334044" />
      </Suspense>
      <PersonCamera />
      <KeepAboveGround />
      <OrbitControls makeDefault target={[0, targetY, 0]} minDistance={view.minDistance} maxDistance={view.maxDistance} maxPolarAngle={Math.PI / 2.02} enableDamping autoRotate={stage !== 'explore'} autoRotateSpeed={0.7} />
    </>
  )
}
