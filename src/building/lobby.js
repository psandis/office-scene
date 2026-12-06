// Where the furniture of the ground-floor lobby stands, as plain numbers, so that the drawing and the tests of
// where people may walk use the same places. Sizes are the kit's own (in kit units) times the kit scale.
import building from "./config/building.json";
import floors from "./config/floors.json";

const KIT = 0.2;
export const SOFA = { width: 9.8 * KIT, depth: 4.1 * KIT, scale: 1.1 };
export const TABLE = { diameter: 6.928 * KIT, scale: 0.6 };
export const PLANT = { size: 0.5 };
export const RECEPTION = { z: -2.7, counter: { width: 3.8, depth: 0.95 }, clerk: { x: 0, z: -1.95 }, plantsX: 2.4 };

// A seating group in a wide hall lies toward its outer end, by the rooms at the sides, so the way from the door to
// the reception stays free; a narrow room gets one sofa in the middle. The row lies toward the facade.
// bias is -1 for a room left of the middle, 1 for one on the right.
// A sofa stands with its back to the facade wall, never in the middle of the room.
export function wallSofaZ(toward, scale = SOFA.scale) {
  return toward * (building.dimensions.depth / 2 - 0.12 - (SOFA.depth / SOFA.scale * scale) / 2);
}

export function seatingPlan(z, width, bias = 1) {
  const toward = Math.sign(z);
  const row = wallSofaZ(toward);
  const wide = width >= 6;
  const sofaX = wide ? bias * 2.6 : 0;
  return {
    toward,
    sofas: [{ x: sofaX, z: row }],
    table: { x: sofaX, z: row - toward * 1.85 },
    plants: wide
      ? [{ x: bias * (width / 2 - 0.5), z: row }, { x: sofaX - bias * 1.7, z: row }]
      : [{ x: -width / 2 + 0.5, z: row }, { x: width / 2 - 0.5, z: row }],
  };
}

const rect = (x, z, width, depth) => ({ minX: x - width / 2, maxX: x + width / 2, minZ: z - depth / 2, maxZ: z + depth / 2 });

// Everything on the ground-floor lobby floor that one cannot walk through.
export function lobbyObstacles() {
  const plan = floors[0];
  const extents = plan.extents ?? building.roomGrid.extents;
  const out = [];
  for (const [name, side] of [["north", 1], ["south", -1]]) {
    plan[name].forEach((room, i) => {
      if (room.type !== "lobby") return;
      const [from, to] = extents[name][i];
      const cx = (from + to) / 2;
      const seating = seatingPlan(side * 4.05, to - from, Math.sign(cx));
      for (const s of seating.sofas) out.push(rect(cx + s.x, s.z, SOFA.width * SOFA.scale, SOFA.depth * SOFA.scale));
      out.push(rect(cx + seating.table.x, seating.table.z, TABLE.diameter * TABLE.scale, TABLE.diameter * TABLE.scale));
      for (const p of seating.plants) out.push(rect(cx + p.x, p.z, PLANT.size, PLANT.size));
    });
  }
  out.push(rect(0, RECEPTION.z, RECEPTION.counter.width, RECEPTION.counter.depth));
  out.push(rect(RECEPTION.clerk.x, RECEPTION.clerk.z, 0.6, 0.6));
  for (const x of [-RECEPTION.plantsX, RECEPTION.plantsX]) out.push(rect(x, RECEPTION.z, PLANT.size, PLANT.size));
  return out;
}
