import { describe, expect, it } from "vitest";
import building from "../../src/building/config/building.json";
import { ENTRANCE_HALF, facadePanes, facadePosts, facadeSides, glassBottom, glassTop } from "../../src/building/facade";

const { dimensions } = building;
const floors = Array.from({ length: dimensions.floorCount }, (_, i) => i);

describe("the outside walls", () => {
  it("run from corner to corner on every side of every floor, with no gap but the entrance", () => {
    for (const index of floors) {
      for (const side of facadeSides(index)) {
        const panes = facadePanes(index).filter((p) => p.side === side.name).sort((a, b) => a.from - b.from);
        expect(panes[0].from).toBe(side.from);
        expect(panes.at(-1).to).toBe(side.to);
        for (let i = 1; i < panes.length; i++) {
          const gap = panes[i].from - panes[i - 1].to;
          expect(gap).toBeCloseTo(side.name === "south" && index === 0 ? 2 * ENTRANCE_HALF : 0, 9);
        }
        const covered = panes.reduce((sum, p) => sum + (p.to - p.from), 0);
        const expected = side.to - side.from - (side.name === "south" && index === 0 ? 2 * ENTRANCE_HALF : 0);
        expect(covered).toBeCloseTo(expected, 9);
      }
    }
  });

  it("have the entrance only on the ground floor, in the south wall", () => {
    const south = (index) => facadePanes(index).filter((p) => p.side === "south");
    expect(south(0)).toHaveLength(2);
    for (const index of floors.slice(1)) expect(south(index)).toHaveLength(1);
    for (const side of ["north", "west", "east"]) expect(facadePanes(0).filter((p) => p.side === side)).toHaveLength(1);
  });

  it("are as high as the walls inside, so the glass never stops short of the slab", () => {
    expect(glassTop - glassBottom).toBeCloseTo(dimensions.wallHeight, 9);
  });

  it("have a post in every corner and none inside the entrance", () => {
    const posts = facadePosts(0);
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      expect(posts.some(([x, z]) => Math.abs(x - (sx * dimensions.length) / 2) < 1e-9 && Math.abs(z - (sz * dimensions.depth) / 2) < 1e-9)).toBe(true);
    }
    expect(posts.some(([x, z]) => z === -dimensions.depth / 2 && Math.abs(x) < ENTRANCE_HALF)).toBe(false);
  });
});
