// The rule every vehicle obeys: do not move while someone is close or in the way ahead.
import surroundings from "../config/surroundings.json";

const { safety } = surroundings;

// Vehicles keep their distance to each other too: the cone ahead is shorter for them.
export function blockedByVehicles(vehicles, self, x, z, dirX, dirZ) {
  for (const [id, v] of vehicles) {
    if (id === self) continue;
    const dx = v.x - x;
    const dz = v.z - z;
    const distance = Math.hypot(dx, dz);
    if (distance < safety.carsAround) return true;
    if (distance < safety.carsAhead && (dx * dirX + dz * dirZ) / distance > safety.cone) return true;
  }
  return false;
}

// people: anything with x and z; (x, z) is the vehicle and (dirX, dirZ) the way it is going, as a unit vector.
export function blocked(people, x, z, dirX, dirZ) {
  for (const p of people) {
    const dx = p.x - x;
    const dz = p.z - z;
    const distance = Math.hypot(dx, dz);
    if (distance < safety.around) return true;
    if (distance < safety.ahead && (dx * dirX + dz * dirZ) / distance > safety.cone) return true;
  }
  return false;
}

// A car at (x, z) that wants to pull out into a lane that runs toward -x waits while another vehicle is coming along that
// lane from behind it: within `behind` metres on the +x side, or still beside it.
export function laneBusy(vehicles, self, x, z) {
  for (const [id, v] of vehicles) {
    if (id === self) continue;
    if (Math.abs(v.z - z) > safety.laneWidth) continue;
    const behind = v.x - x;
    if (behind > -safety.alongside && behind < safety.mergeGap) return true;
  }
  return false;
}
