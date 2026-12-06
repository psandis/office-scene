// Reaches the hands to the keyboard by solving the two arm bones, so no typing animation is needed.
import * as THREE from 'three'
import { aim, worldOf } from './sitPose'

const DOWN = new THREE.Vector3(0, -1, 0)
const UP = new THREE.Vector3(0, 1, 0)

export function createArms(scene) {
  const find = (name) => scene.getObjectByName(name)
  const sides = ['L', 'R'].map((side) => ({
    side,
    upper: find(`UpperArm${side}`),
    lower: find(`LowerArm${side}`),
    wrist: find(`Wrist${side}`),
    head: null,
  }))
  const head = find('Head')
  const bones = [...sides.flatMap((arm) => [arm.upper, arm.lower, arm.wrist]), head]
  const complete = bones.every(Boolean)
  let saved = null

  return {
    complete,
    restore() {
      saved?.forEach(({ bone, quaternion }) => bone.quaternion.copy(quaternion))
      saved = null
    },
    // targets: { L: Vector3, R: Vector3 } in world space; tilt bends the head toward the screen.
    // forward is the way the person faces; the hands lie flat, palms down, fingers pointing that way.
    apply(amount, targets, forward, tilt = 0) {
      if (!complete || amount <= 0.001) return
      saved = bones.map((bone) => ({ bone, quaternion: bone.quaternion.clone() }))
      scene.updateWorldMatrix(true, true)

      // In the model's rest pose the fingers lie along the wrist's +y axis, the palm faces its -z axis
      // and the thumb is toward +x on the left hand and -x on the right, so for both hands the x axis
      // is the person's right.
      const right = forward.clone().cross(UP).normalize()
      const fingers = forward.clone().multiplyScalar(Math.cos(0.12)).addScaledVector(DOWN, Math.sin(0.12)).normalize()
      const flat = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, fingers, new THREE.Vector3().crossVectors(right, fingers)))

      for (const arm of sides) {
        const shoulder = worldOf(arm.upper)
        const upperLength = shoulder.distanceTo(worldOf(arm.lower))
        const lowerLength = worldOf(arm.lower).distanceTo(worldOf(arm.wrist))
        const want = targets[arm.side]
        const reach = Math.min(shoulder.distanceTo(want), upperLength + lowerLength - 0.005)
        const axis = want.clone().sub(shoulder).normalize()
        const hand = shoulder.clone().addScaledVector(axis, reach)

        const along = (upperLength ** 2 - lowerLength ** 2 + reach ** 2) / (2 * reach)
        const rise = Math.sqrt(Math.max(0, upperLength ** 2 - along ** 2))
        // The elbow hangs down and a little outward.
        const pole = DOWN.clone().addScaledVector(new THREE.Vector3(arm.side === 'L' ? -1 : 1, 0, 0), 0.4)
        pole.addScaledVector(axis, -pole.dot(axis)).normalize()
        const elbow = shoulder.clone().addScaledVector(axis, along).addScaledVector(pole, rise)

        aim(arm.upper, () => worldOf(arm.lower), elbow.clone().sub(shoulder).normalize(), amount)
        aim(arm.lower, () => worldOf(arm.wrist), hand.clone().sub(worldOf(arm.lower)).normalize(), amount)

        arm.lower.updateWorldMatrix(false, true)
        const inverseParent = arm.wrist.parent.getWorldQuaternion(new THREE.Quaternion()).invert()
        arm.wrist.quaternion.slerp(inverseParent.multiply(flat), amount)
        arm.wrist.updateWorldMatrix(false, true)
      }

      if (tilt) {
        head.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), tilt * amount))
      }
    },
  }
}
