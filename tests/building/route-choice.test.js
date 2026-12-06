import { describe, expect, it } from "vitest";
import { buildGraph, findRoute } from "../../src/building/brain/graph";

const graph = buildGraph();
const kinds = (route) => route.map((step) => step.edge.kind ?? "walk");

describe("choosing between the stairs and the lift", () => {
  it("can be told to avoid either", () => {
    expect(kinds(findRoute(graph, "inside", "f2.corM", { avoid: "stairs" }))).toContain("lift");
    expect(kinds(findRoute(graph, "inside", "f2.corM", { avoid: "stairs" }))).not.toContain("stairs");
    expect(kinds(findRoute(graph, "inside", "f2.corM", { avoid: "lift" }))).toContain("stairs");
    expect(kinds(findRoute(graph, "inside", "f2.corM", { avoid: "lift" }))).not.toContain("lift");
  });
});
