import { describe, expect, it } from "vitest";
import { diffLines, formatDiff } from "./diff";

describe("diffLines", () => {
  it("marks kept, removed and added lines", () => {
    expect(diffLines("a\nb\nc\n", "a\nx\nc\n")).toEqual([
      { kind: "same", text: "a" },
      { kind: "removed", text: "b" },
      { kind: "added", text: "x" },
      { kind: "same", text: "c" },
    ]);
  });

  it("formats changes with context and gaps", () => {
    const before = "1\n2\n3\n4\n5\n6\n7\n8\n";
    const after = "1\n2\n3\n4\n5\n6\n7\nX\n";
    expect(formatDiff(diffLines(before, after), 1)).toEqual(["  7", "- 8", "+ X"]);
    expect(formatDiff(diffLines("a\nb\nc\nd\ne\n", "A\nb\nc\nd\nE\n"), 0)).toEqual([
      "- a",
      "+ A",
      "…",
      "- e",
      "+ E",
    ]);
  });
});
