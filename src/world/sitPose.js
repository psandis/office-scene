// Seats a character by bending the legs, so no model needs a sitting animation of its own.
import * as THREE from 'three'

const DOWN = new THREE.Vector3(0, -1, 0)

export const worldOf = (bone) => bone.getWorldPosition(new THREE.Vector3())

function moveTo(bone, world) {
  bone.position.copy(bone.parent.worldToLocal(world.clone()))
  bone.updateWorldMatrix(false, true)
}

// Turns a bone so that the point it carries lies in the wanted direction.
export function aim(bone, point, direction, amount) {
  const current = point().sub(worldOf(bone)).normalize()
  const target = current.clone().lerp(direction, amount).normalize()
  const turn = new THREE.Quaternion().setFromUnitVectors(current, target)
  const world = turn.multiply(bone.getWorldQuaternion(new THREE.Quaternion()))
  bone.quaternion.copy(bone.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(world))
  bone.updateWorldMatrix(false, true)
}

export function createSitter(scene) {
  const find = (name) => scene.getObjectByName(name)
  const body = find('Body')
  const legs = ['L', 'R'].map((side) => ({
    upper: find(`UpperLeg${side}`),
    lower: find(`LowerLeg${side}`),
    foot: find(`Foot${side}`),
  }))
  const bones = [body, ...legs.flatMap((leg) => [leg.upper, leg.lower, leg.foot])]
  const complete = bones.every(Boolean)
  let saved = null

  return {
    complete,
    // Puts the bones back before the animation moves them again.
    restore() {
      saved?.forEach(({ bone, position, quaternion }) => {
        bone.position.copy(position)
        bone.quaternion.copy(quaternion)
      })
      saved = null
    },
    apply(amount, seatY, forward) {
      if (!complete || amount <= 0.001) return
      saved = bones.map((bone) => ({ bone, position: bone.position.clone(), quaternion: bone.quaternion.clone() }))
      scene.updateWorldMatrix(true, true)

      const measured = legs.map((leg) => {
        const ankle = worldOf(leg.foot)
        return {
          ...leg,
          ankle,
          // Where the ankle is, seen from the shin, and how long the shin is.
          held: leg.lower.worldToLocal(ankle.clone()),
          shin: ankle.distanceTo(worldOf(leg.lower)),
          hip: worldOf(leg.upper).y,
        }
      })

      const drop = ((measured[0].hip + measured[1].hip) / 2 - seatY) * amount
      moveTo(body, worldOf(body).setY(worldOf(body).y - drop))

      for (const leg of measured) {
        const thigh = forward.clone().setY(0.06).normalize()
        aim(leg.upper, () => worldOf(leg.lower), thigh, amount)
        aim(leg.lower, () => leg.lower.localToWorld(leg.held.clone()), DOWN.clone().addScaledVector(forward, 0.12).normalize(), amount)
        const bent = leg.lower.localToWorld(leg.held.clone())
        bent.y = Math.max(bent.y, leg.ankle.y)
        moveTo(leg.foot, leg.ankle.clone().lerp(bent, amount))
      }
    },
  }
}
