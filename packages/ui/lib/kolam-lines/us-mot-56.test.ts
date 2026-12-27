import { describe, expect, it } from "vitest";
import {
  designMirrors,
  diamondLattice,
  drawStretch,
  type KolamGrid,
  type KolamSymmetry,
  kolamRandom,
  loopPath,
  makeKolam,
  sideGroups,
  squareLattice,
  weaveMirrors,
} from "./kolam-lines";

const symmetries: KolamSymmetry[] = ["none", "mirror", "four-way", "rotational"];
const grids: KolamGrid[] = ["square", "diamond"];

describe("US-MOT-56 the sikku line", () => {
  it.each(symmetries)("closes on itself and goes round every dot, with %s symmetry", (symmetry) => {
    for (const seed of [1, 108, 4000]) {
      const { loops, dots } = makeKolam({ cols: 8, rows: 6, symmetry, seed, unit: 40 });
      expect(dots).toHaveLength(8 * 6 * 2);
      // Every dot has four pieces of line round it, and no piece is drawn twice.
      const pieces = loops.flatMap((loop) => [...loop.pieces]);
      expect(new Set(pieces).size).toBe(pieces.length);
      expect(pieces).toHaveLength(8 * 6 * 4);
      for (const { curves } of loops) {
        expect(curves.at(-2)).toBeCloseTo(curves[0] ?? Number.NaN, 6);
        expect(curves.at(-1)).toBeCloseTo(curves[1] ?? Number.NaN, 6);
      }
    }
  });

  it("never touches a dot, round or pointed", () => {
    for (const curve of [0, 0.5, 1]) {
      const { loops, dots } = makeKolam({ cols: 7, rows: 5, curve, seed: 12, unit: 40 });
      let nearest = Number.POSITIVE_INFINITY;
      for (const { curves } of loops)
        for (let i = 0; i < curves.length; i += 8)
          for (let dot = 0; dot < dots.length; dot += 2)
            nearest = Math.min(
              nearest,
              Math.hypot(
                (curves[i] ?? 0) - (dots[dot] ?? 0),
                (curves[i + 1] ?? 0) - (dots[dot + 1] ?? 0),
              ),
            );
      expect(nearest).toBeGreaterThan(8);
    }
  });

  it("is one unbroken line when asked for one, and more when asked for more", () => {
    const count = (loops: number) =>
      makeKolam({ cols: 14, rows: 8, symmetry: "mirror", loops, seed: 108, unit: 40 }).loops.length;
    expect(count(1)).toBe(1);
    expect(count(4)).toBeGreaterThan(1);
  });

  it.each(grids)(
    "gives the same design for a seed, and others for other seeds, on a %s grid",
    (grid) => {
      const draw = (seed: number) =>
        makeKolam({ cols: 6, grid, seed, unit: 30 }).loops.map(loopPath).join("");
      expect(draw(108)).toBe(draw(108));
      expect(new Set([1, 2, 3, 4].map(draw)).size).toBeGreaterThan(2);
    },
  );

  it("keeps a design's symmetry", () => {
    const lattice = squareLattice(9, 9);
    for (const symmetry of symmetries) {
      const groups = sideGroups(lattice, symmetry);
      const mirrors = designMirrors(lattice, groups, 1, 7);
      for (const group of groups)
        expect(new Set([...group].map((side) => mirrors[side])).size).toBe(1);
    }
  });

  it("weaves a few sides at a time and keeps the rest", () => {
    const lattice = diamondLattice(5, 4);
    const groups = sideGroups(lattice, "four-way");
    const random = kolamRandom(5);
    const mirrors = designMirrors(lattice, groups, 1, 5);
    const next = weaveMirrors(lattice, groups, mirrors, 1, random);
    const changed = [...(next ?? [])].filter((mirror, side) => mirror !== mirrors[side]).length;
    expect(changed).toBeGreaterThan(0);
    expect(changed).toBeLessThan(mirrors.length / 3);
  });

  it("draws any stretch of a line, also past its start", () => {
    const [loop] = makeKolam({ cols: 4, seed: 3, unit: 20 }).loops;
    if (!loop) throw new Error("no line");
    const curves = (from: number, to: number) => {
      const calls: string[] = [];
      const pen = {
        moveTo: () => void calls.push("move"),
        bezierCurveTo: () => void calls.push("curve"),
      };
      drawStretch(loop, from, to, () => pen);
      return calls;
    };
    expect(curves(0, loop.total).filter((name) => name === "curve")).toHaveLength(
      loop.pieces.length,
    );
    expect(curves(5, 5)).toEqual([]);
    // A stretch over the start is two strokes.
    expect(curves(loop.total - 10, loop.total + 10).filter((name) => name === "move")).toHaveLength(
      2,
    );
  });
});
