import { useRef, useCallback } from 'react'
import { useFrame } from '@react-three/fiber'
import useStore from '../store'
import { createEffect } from '../sound'
import { timeStore } from '../world/timeStore'
import { crew, stepDog } from '../world/crew'
import { gaitFor, smoothstep } from '../world/gait'
import { useCrewModel } from '../world/useCrewModel'
import people from '../data/people.json'

const config = people.dog
const scale = config.height / config.modelHeight
const stride = { walk: config.modelStride.walk * scale, run: config.modelStride.run * scale }
const DOG_SOUND = import.meta.env.BASE_URL + 'sounds/freesound_community-small-dog-81977.mp3'

export default function Shiba() {
  const { scene, mixer, actions } = useCrewModel(config)
  const group = useRef()
  const audio = useRef(null)
  const resting = useRef(1)
  const ready = useStore((s) => s.introStage !== 'loading')

  const bark = useCallback(() => {
    if (!audio.current) {
      audio.current = createEffect(DOG_SOUND)
      audio.current.volume = 0.5
    }
    audio.current.currentTime = 0
    audio.current.play().catch(() => {})
  }, [])

  useFrame((_, delta) => {
    const dog = crew.dog
    const pace = Math.max(1, Math.min(3, timeStore.paused ? 1 : timeStore.speed))
    const dt = Math.min(delta, 0.05) * pace
    stepDog(dog, crew.worker, dt)

    resting.current += ((dog.resting ? 1 : 0) - resting.current) * Math.min(1, dt * 3)
    const lying = smoothstep(0.02, 0.98, resting.current)
    const gait = gaitFor(dog.speed, stride)
    actions.idle.setEffectiveWeight(gait.idle * (1 - lying))
    actions.rest.setEffectiveWeight(lying)
    actions.walk.setEffectiveWeight(gait.walk)
    actions.run.setEffectiveWeight(gait.run)
    actions.walk.timeScale = gait.walkRate
    actions.run.timeScale = gait.runRate
    mixer.update(dt)

    const g = group.current
    g.visible = ready
    g.position.set(dog.x, 0, dog.z)
    g.rotation.y = dog.heading
  })

  return (
    <group ref={group} visible={false}>
      <mesh visible={false} position={[0, 0.25, 0]} onClick={(e) => { e.stopPropagation(); bark() }}>
        <boxGeometry args={[0.4, 0.5, 0.7]} />
      </mesh>
      <primitive object={scene} scale={scale} />
    </group>
  )
}
