import { ContactShadows, OrbitControls, SoftShadows } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { Suspense, useEffect, useRef } from 'react'
import { ACESFilmicToneMapping, Box3, NoToneMapping, Vector3 } from 'three'
import useStore from '../store'
import Building from './Building'
import { FLOOR_HEIGHT } from './buildingData'
import { positions } from './brain/registry'
import light from './config/light.json'
import Lighting from './scene/Lighting'
import SkyDome from './scene/SkyDome'
import TimeKeeper from './scene/TimeKeeper'
import surroundings from './config/surroundings.json'
import building from './config/building.json'
import quality from '../data/quality.json'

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

// Shadows cost a draw of everything that casts one, and thousands of small things (cups, boxes, parts of cars) cast shadows
// too small to see. Only what is large, and the people, keeps its shadow. Models arrive late, so it is looked at again.
function ShadowBudget() {
  const scene = useThree((s) => s.scene)
  const level = useStore((s) => s.quality)
  useEffect(() => {
    const limit = quality.levels[level].shadowMinimum
    const box = new Box3()
    const size = new Vector3()
    const scale = new Vector3()
    const trim = () => {
      scene.traverse((object) => {
        if (!object.isMesh || object.isSkinnedMesh) return
        // What the mesh did before this looked at it, kept so that a finer level can give shadows back.
        if (object.userData.shadowOriginal === undefined) object.userData.shadowOriginal = object.castShadow
        if (!object.userData.shadowOriginal) return
        if (!object.geometry.boundingBox) object.geometry.computeBoundingBox()
        box.copy(object.geometry.boundingBox)
        box.getSize(size)
        object.getWorldScale(scale)
        const longest = Math.max(size.x * scale.x, size.y * scale.y, size.z * scale.z)
        object.castShadow = longest >= limit
      })
    }
    trim()
    const timer = setInterval(trim, 2000)
    return () => clearInterval(timer)
  }, [scene, level])
  return null
}

// The whole building seen from outside, with light and fog of its own.
export default function BuildingScene() {
  const { gl, camera } = useThree()
  const level = useStore((s) => s.quality)
  const soft = quality.levels[level].softShadows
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
      <fog attach="fog" args={['#cfdce1', light.fog.near, light.fog.far]} />
      <SkyDome />
      <TimeKeeper />
      <Lighting />
      {soft && <SoftShadows key={level} size={soft.size} samples={soft.samples} focus={0.45} />}
      <ShadowBudget />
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
