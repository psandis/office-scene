import { useMemo, useRef, useCallback } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import useStore from '../store'
import { createEffect } from '../sound'
import { timeStore } from '../world/timeStore'
import { crew, intentAt, stepWorker, placeWorker } from '../world/crew'
import { gaitFor } from '../world/gait'
import { createSitter } from '../world/sitPose'
import { createArms } from '../world/armPose'
import { useCrewModel } from '../world/useCrewModel'
import people from '../data/people.json'

const config = people.worker
const scale = config.height / config.modelHeight
const stride = { walk: config.modelStride.walk * scale, run: config.modelStride.run * scale }
const TYPING_SOUND = import.meta.env.BASE_URL + 'sounds/dragon-studio-keyboard-typing-sound-effect-335503.mp3'
// How far the chair has rolled in; the hands stay on the laptop, which does not move.
const chairShift = (w) => config.chair.tuckDistance * w.tuck
const clamp = (value, low, high) => Math.max(low, Math.min(high, value))

export default function Worker() {
  const { scene, mixer, actions } = useCrewModel(config)
  const sitter = useMemo(() => createSitter(scene), [scene])
  const arms = useMemo(() => createArms(scene), [scene])
  const group = useRef()
  const last = useRef({ hour: null })
  const audio = useRef(null)
  const timer = useRef(null)
  const ready = useStore((s) => s.introStage !== 'loading')
  const targets = useMemo(() => ({ L: new THREE.Vector3(), R: new THREE.Vector3() }), [])

  const typing = useCallback(() => {
    if (!audio.current) {
      audio.current = createEffect(TYPING_SOUND)
      audio.current.volume = 0.5
    }
    clearTimeout(timer.current)
    audio.current.currentTime = 0
    audio.current.play().catch(() => {})
    timer.current = setTimeout(() => audio.current.pause(), 5000)
  }, [])

  useFrame((state, delta) => {
    const w = crew.worker
    const hour = timeStore.hour
    const intent = intentAt(hour)
    const jumped = last.current.hour !== null && Math.abs(((hour - last.current.hour + 36) % 24) - 12) > people.worker.snapHours
    if (last.current.hour === null || jumped) placeWorker(w, intent)
    last.current.hour = hour

    const pace = clamp(timeStore.paused ? 1 : timeStore.speed, config.timeScale.min, config.timeScale.max)
    const dt = Math.min(delta, 0.05) * pace
    stepWorker(w, intent, dt)

    arms.restore()
    sitter.restore()
    const gait = gaitFor(w.speed, stride)
    const standing = 1 - w.sit
    actions.idle.setEffectiveWeight(gait.idle)
    actions.walk.setEffectiveWeight(gait.walk * standing)
    actions.run.setEffectiveWeight(gait.run * standing)
    actions.walk.timeScale = gait.walkRate
    actions.run.timeScale = gait.runRate
    mixer.update(dt)

    const g = group.current
    g.visible = ready && w.visible
    g.position.set(w.x, 0, w.z)
    g.rotation.y = w.heading
    g.updateWorldMatrix(true, true)

    if (w.sit > 0.001) {
      const forward = new THREE.Vector3(Math.sin(w.heading), 0, Math.cos(w.heading))
      sitter.apply(w.sit, config.sit.hipHeight, forward)
      const t = state.clock.elapsedTime
      const { left, right, lift, sway } = config.hands
      // Short bursts of typing with a rest in between; each hand taps at its own pace.
      const burst = Math.max(0, Math.sin(t * 0.9) + 0.35) / 1.35
      const tap = (rate, phase) => Math.abs(Math.sin(t * rate + phase)) * lift * burst
      const drift = (rate, phase) => Math.sin(t * rate + phase) * sway * burst
      // He sits at the chair, which rolls in; the hands follow the body in z.
      const roll = w.z - config.places.seat.z
      targets.L.set(left.x + drift(5.3, 0), left.y - tap(11, 0), left.z + drift(3.1, 1) + (roll - chairShift(w)))
      targets.R.set(right.x + drift(4.7, 2), right.y - tap(9.3, 1.3), right.z + drift(3.7, 0.4) + (roll - chairShift(w)))
      arms.apply(w.sit, targets, forward, config.hands.headTilt)
    }
  })

  return (
    <group ref={group} visible={false}>
      <mesh visible={false} position={[0, 0.7, 0]} onClick={(e) => { e.stopPropagation(); typing() }}>
        <boxGeometry args={[0.5, 1.4, 0.4]} />
      </mesh>
      <primitive object={scene} scale={scale} />
    </group>
  )
}
