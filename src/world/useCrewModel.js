import { useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'

export const modelUrl = (file) => `${import.meta.env.BASE_URL}models/${file}`

// A private copy of a character with its animations ready to be blended.
export function useCrewModel(config) {
  const gltf = useGLTF(modelUrl(config.model))
  return useMemo(() => {
    const scene = clone(gltf.scene)
    scene.traverse((object) => {
      if (!object.isMesh) return
      object.castShadow = true
      object.frustumCulled = false
      object.material = object.material.clone()
      object.material.metalness = 0
      object.material.roughness = 0.8
      const wanted = config.colors?.[object.material.name]
      if (wanted) object.material.color.set(wanted)
    })
    const mixer = new THREE.AnimationMixer(scene)
    const actions = Object.fromEntries(
      Object.entries(config.clips).map(([role, name]) => {
        const action = mixer.clipAction(THREE.AnimationClip.findByName(gltf.animations, name))
        action.play()
        action.setEffectiveWeight(role === 'idle' ? 1 : 0)
        return [role, action]
      })
    )
    return { scene, mixer, actions }
  }, [gltf, config])
}
