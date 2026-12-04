import { diffIndices } from "node-diff3";
import { diffLines, splitLines } from "./diff";

/**
 * A stretch of a three-way merge. `unchanged` is the same on every side; `yours` and `theirs` were
 * changed on one side only (they merge on their own); `same` was changed the same way on both;
 * `conflict` was changed differently on both and needs a choice.
 */
export interface Hunk {
  kind: "unchanged" | "yours" | "theirs" | "same" | "conflict";
  base: string[];
  yours: string[];
  theirs: string[];
  /** 1-based first line of this stretch in yours and in theirs. */
  yoursStart: number;
  theirsStart: number;
  /** A name for the stretch, from the item's sections, or "Lines N–M". */
  label: string;
}

/** How a conflict was resolved: your lines, the registry's, or yours followed by theirs. */
export type Choice = "mine" | "theirs" | "both";

interface Change {
  oStart: number;
  oLength: number;
  content: string[];
  side: "a" | "b";
}

function changes(base: string[], other: string[], side: "a" | "b"): Change[] {
  return diffIndices(base, other).map((c) => ({
    oStart: c.buffer1[0],
    oLength: c.buffer1[1],
    content: c.buffer2Content,
    side,
  }));
}

/** The lines of one side across a base range, with that side's changes applied. */
function sideContent(base: string[], from: number, to: number, list: Change[]): string[] {
  const out: string[] = [];
  let at = from;
  for (const change of list) {
    out.push(...base.slice(at, change.oStart));
    out.push(...change.content);
    at = change.oStart + change.oLength;
  }
  out.push(...base.slice(at, to));
  return out;
}

const equal = (a: string[], b: string[]) =>
  a.length === b.length && a.every((line, i) => line === b[i]);

export interface Section {
  label: string;
  /** 1-based first and last line in the registry's file. */
  from: number;
  to: number;
}

/**
 * Merges base (the installed version), yours (the file on disk) and theirs (the new version) line
 * by line into hunks. Changes on one side merge on their own; overlapping different changes are
 * conflicts.
 */
export function threeWayMerge(
  baseText: string,
  yoursText: string,
  theirsText: string,
  sections: Section[] = [],
): Hunk[] {
  const base = splitLines(baseText);
  const all = [
    ...changes(base, splitLines(yoursText), "a"),
    ...changes(base, splitLines(theirsText), "b"),
  ].sort((x, y) => x.oStart - y.oStart || x.oLength - y.oLength);

  // Group changes whose base ranges overlap or touch at the same point.
  const groups: Change[][] = [];
  for (const change of all) {
    const last = groups[groups.length - 1];
    const end = last ? Math.max(...last.map((c) => c.oStart + c.oLength)) : -1;
    const overlaps =
      last &&
      (change.oStart < end ||
        (change.oStart === end && last.some((c) => c.oLength === 0 || change.oLength === 0)) ||
        last.some((c) => c.oStart === change.oStart));
    if (last && overlaps) last.push(change);
    else groups.push([change]);
  }

  const hunks: Hunk[] = [];
  let at = 0;
  let deltaA = 0;
  let deltaB = 0;
  const label = (theirsStart: number, length: number) => {
    const end = theirsStart + Math.max(length, 1) - 1;
    const section = sections.find((s) => theirsStart <= s.to && end >= s.from);
    return section ? section.label : `Lines ${theirsStart}–${end}`;
  };
  const push = (hunk: Omit<Hunk, "label">) =>
    hunks.push({ ...hunk, label: label(hunk.theirsStart, hunk.theirs.length) });

  for (const group of groups) {
    const from = Math.min(...group.map((c) => c.oStart));
    const to = Math.max(...group.map((c) => c.oStart + c.oLength));
    if (from > at) {
      const lines = base.slice(at, from);
      push({
        kind: "unchanged",
        base: lines,
        yours: lines,
        theirs: lines,
        yoursStart: at + deltaA + 1,
        theirsStart: at + deltaB + 1,
      });
    }
    const aChanges = group.filter((c) => c.side === "a");
    const bChanges = group.filter((c) => c.side === "b");
    const baseLines = base.slice(from, to);
    const yours = sideContent(base, from, to, aChanges);
    const theirs = sideContent(base, from, to, bChanges);
    const kind: Hunk["kind"] =
      aChanges.length === 0
        ? "theirs"
        : bChanges.length === 0
          ? "yours"
          : equal(yours, theirs)
            ? "same"
            : "conflict";
    push({
      kind,
      base: baseLines,
      yours,
      theirs,
      yoursStart: from + deltaA + 1,
      theirsStart: from + deltaB + 1,
    });
    deltaA += yours.length - baseLines.length;
    deltaB += theirs.length - baseLines.length;
    at = to;
  }
  if (at < base.length) {
    const lines = base.slice(at);
    push({
      kind: "unchanged",
      base: lines,
      yours: lines,
      theirs: lines,
      yoursStart: at + deltaA + 1,
      theirsStart: at + deltaB + 1,
    });
  }
  return hunks;
}

/** The lines a hunk contributes once resolved (conflicts need a choice; `undefined` keeps markers). */
export function resolveHunk(
  hunk: Hunk,
  choice: Choice | undefined,
  theirsLabel = "registry",
): string[] {
  switch (hunk.kind) {
    case "unchanged":
    case "yours":
      return choice === "theirs" ? hunk.theirs : hunk.yours;
    case "theirs":
      return choice === "mine" ? hunk.yours : hunk.theirs;
    case "same":
      return hunk.theirs;
    case "conflict":
      if (choice === "mine") return hunk.yours;
      if (choice === "theirs") return hunk.theirs;
      if (choice === "both") return [...hunk.yours, ...hunk.theirs];
      return ["<<<<<<< yours", ...hunk.yours, "=======", ...hunk.theirs, `>>>>>>> ${theirsLabel}`];
  }
}

/** The merged text: each hunk resolved by its choice (auto hunks take their changed side). */
export function mergedText(
  hunks: Hunk[],
  choices: ReadonlyMap<number, Choice> = new Map(),
  theirsLabel?: string,
): string {
  const lines = hunks.flatMap((hunk, index) => resolveHunk(hunk, choices.get(index), theirsLabel));
  return lines.length === 0 ? "" : `${lines.join("\n")}\n`;
}

/**
 * Hunks between yours and theirs when there is no base (no installed version to compare with):
 * every stretch that differs is a conflict.
 */
export function twoWayConflicts(yoursText: string, theirsText: string): Hunk[] {
  const hunks: Hunk[] = [];
  let yoursLine = 1;
  let theirsLine = 1;
  let pending: { yours: string[]; theirs: string[] } | null = null;
  const flush = () => {
    if (!pending) return;
    hunks.push({
      kind: "conflict",
      base: [],
      yours: pending.yours,
      theirs: pending.theirs,
      yoursStart: yoursLine - pending.yours.length,
      theirsStart: theirsLine - pending.theirs.length,
      label: `Lines ${theirsLine - pending.theirs.length}–${Math.max(theirsLine - 1, theirsLine - pending.theirs.length)}`,
    });
    pending = null;
  };
  for (const part of diffLines(yoursText, theirsText)) {
    if (part.kind === "same") {
      flush();
      hunks.push({
        kind: "unchanged",
        base: [part.text],
        yours: [part.text],
        theirs: [part.text],
        yoursStart: yoursLine,
        theirsStart: theirsLine,
        label: `Lines ${theirsLine}–${theirsLine}`,
      });
      yoursLine++;
      theirsLine++;
      continue;
    }
    pending ??= { yours: [], theirs: [] };
    if (part.kind === "removed") {
      pending.yours.push(part.text);
      yoursLine++;
    } else {
      pending.theirs.push(part.text);
      theirsLine++;
    }
  }
  flush();
  return hunks;
}
