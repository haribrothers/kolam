import { describe, expect, it } from "vitest";
import { mergedText, threeWayMerge } from "./merge";

const lines = (...l: string[]) => `${l.join("\n")}\n`;
const base = lines("a", "b", "c", "d", "e", "f");

describe("threeWayMerge", () => {
  it("fast-forwards when only the registry changed", () => {
    const theirs = lines("a", "B", "c", "d", "e", "f");
    const hunks = threeWayMerge(base, base, theirs);
    expect(hunks.map((h) => h.kind)).toEqual(["unchanged", "theirs", "unchanged"]);
    expect(mergedText(hunks)).toBe(theirs);
  });

  it("keeps your one-sided change and adds the registry's elsewhere", () => {
    const yours = lines("A", "b", "c", "d", "e", "f");
    const theirs = lines("a", "b", "c", "d", "E", "f");
    const hunks = threeWayMerge(base, yours, theirs);
    expect(hunks.filter((h) => h.kind !== "unchanged").map((h) => h.kind)).toEqual([
      "yours",
      "theirs",
    ]);
    expect(mergedText(hunks)).toBe(lines("A", "b", "c", "d", "E", "f"));
  });

  it("finds a conflict when both changed the same lines differently", () => {
    const yours = lines("a", "b", "MINE", "d", "e", "f");
    const theirs = lines("a", "b", "THEIRS", "d", "e", "f");
    const hunks = threeWayMerge(base, yours, theirs);
    const conflict = hunks.find((h) => h.kind === "conflict");
    expect(conflict).toMatchObject({
      yours: ["MINE"],
      theirs: ["THEIRS"],
      yoursStart: 3,
      theirsStart: 3,
      label: "Lines 3–3",
    });
    expect(mergedText(hunks, new Map(), "registry 1.4.0")).toBe(
      lines(
        "a",
        "b",
        "<<<<<<< yours",
        "MINE",
        "=======",
        "THEIRS",
        ">>>>>>> registry 1.4.0",
        "d",
        "e",
        "f",
      ),
    );
    const index = hunks.indexOf(conflict as never);
    expect(mergedText(hunks, new Map([[index, "mine"]]))).toBe(yours);
    expect(mergedText(hunks, new Map([[index, "theirs"]]))).toBe(theirs);
    expect(mergedText(hunks, new Map([[index, "both"]]))).toBe(
      lines("a", "b", "MINE", "THEIRS", "d", "e", "f"),
    );
  });

  it("treats the same change on both sides as nothing to do", () => {
    const both = lines("a", "b", "X", "d", "e", "f");
    const hunks = threeWayMerge(base, both, both);
    expect(hunks.some((h) => h.kind === "same")).toBe(true);
    expect(mergedText(hunks)).toBe(both);
  });

  it("labels hunks from the item's sections", () => {
    const theirs = lines("a", "B", "c", "d", "e", "f");
    const hunks = threeWayMerge(base, base, theirs, [{ label: "Sizes", from: 2, to: 3 }]);
    expect(hunks.find((h) => h.kind === "theirs")?.label).toBe("Sizes");
  });

  it("tracks where each side's lines are after earlier insertions", () => {
    const yours = lines("a", "new1", "new2", "b", "c", "d", "e", "f");
    const theirs = lines("a", "b", "c", "d", "e", "F");
    const hunks = threeWayMerge(base, yours, theirs);
    const change = hunks.find((h) => h.kind === "theirs");
    expect(change).toMatchObject({ yoursStart: 8, theirsStart: 6 });
    expect(mergedText(hunks)).toBe(lines("a", "new1", "new2", "b", "c", "d", "e", "F"));
  });
});

describe("twoWayConflicts", () => {
  it("makes every differing stretch a conflict", async () => {
    const { twoWayConflicts } = await import("./merge");
    const hunks = twoWayConflicts(lines("a", "mine", "c"), lines("a", "theirs", "c", "d"));
    expect(hunks.filter((h) => h.kind === "conflict").map((h) => [h.yours, h.theirs])).toEqual([
      [["mine"], ["theirs"]],
      [[], ["d"]],
    ]);
    expect(mergedText(hunks)).toContain("<<<<<<< yours");
  });
});
