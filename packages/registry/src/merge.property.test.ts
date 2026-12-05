import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { mergedText, splitLines, threeWayMerge, twoWayConflicts } from "./index";

// Edits are random line insertions, deletions and replacements on a base file.
const line = fc.stringMatching(/^[a-z]{1,6}$/);
const base = fc.array(line, { minLength: 1, maxLength: 14 });
type Edit = { at: number; kind: "insert" | "delete" | "replace"; text: string };
const edits = fc.array(
  fc.record({ at: fc.nat(), kind: fc.constantFrom("insert", "delete", "replace"), text: line }),
  { maxLength: 4 },
) as fc.Arbitrary<Edit[]>;

function apply(lines: string[], list: Edit[]): string[] {
  const out = [...lines];
  for (const edit of list) {
    const at = out.length === 0 ? 0 : edit.at % (out.length + (edit.kind === "insert" ? 1 : 0));
    if (edit.kind === "insert") out.splice(at, 0, edit.text);
    else if (out.length > 0 && edit.kind === "delete") out.splice(at, 1);
    else if (out.length > 0) out[at] = `${edit.text}!`;
  }
  return out;
}
const text = (lines: string[]) => (lines.length ? `${lines.join("\n")}\n` : "");

describe("merges never lose local edits", () => {
  it("keeps every line of yours when every conflict takes yours", () => {
    fc.assert(
      fc.property(base, edits, edits, (b, mine, theirs) => {
        const yours = text(apply(b, mine));
        const registry = text(apply(b, theirs));
        const hunks = threeWayMerge(text(b), yours, registry);
        const choices = new Map(
          hunks.flatMap((h, i) => (h.kind === "conflict" ? [[i, "mine" as const]] : [])),
        );
        const merged = splitLines(mergedText(hunks, choices));
        // Every hunk you changed survives as you wrote it.
        for (const hunk of hunks.filter((h) => h.kind === "yours" || h.kind === "conflict")) {
          for (const kept of hunk.yours) expect(merged).toContain(kept);
        }
      }),
      { numRuns: 300 },
    );
  });

  it("reproduces yours exactly when the registry changed nothing", () => {
    fc.assert(
      fc.property(base, edits, (b, mine) => {
        const yours = text(apply(b, mine));
        expect(mergedText(threeWayMerge(text(b), yours, text(b)))).toBe(yours);
      }),
      { numRuns: 300 },
    );
  });

  it("reproduces theirs exactly when you changed nothing", () => {
    fc.assert(
      fc.property(base, edits, (b, theirs) => {
        const registry = text(apply(b, theirs));
        expect(mergedText(threeWayMerge(text(b), text(b), registry))).toBe(registry);
      }),
      { numRuns: 300 },
    );
  });

  it("turns any difference into a conflict that can rebuild either side when there is no base", () => {
    fc.assert(
      fc.property(base, base, (a, b) => {
        const hunks = twoWayConflicts(text(a), text(b));
        const mine = new Map(
          hunks.flatMap((h, i) => (h.kind === "conflict" ? [[i, "mine" as const]] : [])),
        );
        const theirs = new Map(
          hunks.flatMap((h, i) => (h.kind === "conflict" ? [[i, "theirs" as const]] : [])),
        );
        expect(mergedText(hunks, mine)).toBe(text(a));
        expect(mergedText(hunks, theirs)).toBe(text(b));
      }),
      { numRuns: 300 },
    );
  });
});
