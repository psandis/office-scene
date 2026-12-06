// What the sky and the water share: written once a frame by the lighting, read by the shaders.
import * as THREE from 'three'
import light from '../config/light.json'
import time from '../config/time.json'

export const atmosphere = {
  time: { value: 0 },
  zenith: { value: new THREE.Color() },
  horizon: { value: new THREE.Color() },
  glow: { value: new THREE.Color() },
  cloud: { value: new THREE.Color() },
  moonColor: { value: new THREE.Color(time.moon.color) },
  moonSize: { value: time.moon.size },
  cover: { value: light.sky.cloudCover },
  speed: { value: light.sky.cloudSpeed },
  sun: { value: new THREE.Vector3(0, 1, 0) },
  moon: { value: new THREE.Vector3(0, -1, 0) },
  stars: { value: 0 },
  dark: { value: 0 },
}

export const waterSky = { value: new THREE.Color() }
