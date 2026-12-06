// What the light writes each frame for the window, the ceiling lights and the clock to read.
import * as THREE from 'three'

export const daylight = {
  hour: 0,
  lights: 1,
  glass: 0.5,
  stars: 0,
  dark: 0,
  skyTop: new THREE.Color(),
  skyBottom: new THREE.Color(),
}
