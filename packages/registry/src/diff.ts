import { diffLines as jsDiffLines } from "diff";

/** One line of a line diff: kept, removed from the old text, or added in the new text. */
export interface DiffLine {
  kind: "same" | "removed" | "added";
  text: string;
}

/** Splits text into lines, without the last empty line of a trailing newline. */
export function splitLines(text: string): string[] {
  const lines = text.split("\n");
  if (lines[lines.length - 1] === "") lines.pop();
  return lines;
}

/** The line diff from `before` to `after`. */
export function diffLines(before: string, after: string): DiffLine[] {
  const out: DiffLine[] = [];
  for (const part of jsDiffLines(before, after)) {
    const kind = part.added ? "added" : part.removed ? "removed" : "same";
    for (const text of splitLines(part.value)) out.push({ kind, text });
  }
  return out;
}

/** The changed lines with up to `context` unchanged lines around each change, unified-diff style. */
export function formatDiff(lines: DiffLine[], context = 2): string[] {
  const keep = new Set<number>();
  lines.forEach((line, index) => {
    if (line.kind === "same") return;
    for (
      let k = Math.max(0, index - context);
      k <= Math.min(lines.length - 1, index + context);
      k++
    )
      keep.add(k);
  });
  const out: string[] = [];
  let last = -1;
  for (const index of [...keep].sort((x, y) => x - y)) {
    if (last !== -1 && index > last + 1) out.push("…");
    const line = lines[index] as DiffLine;
    out.push(`${line.kind === "added" ? "+" : line.kind === "removed" ? "-" : " "} ${line.text}`);
    last = index;
  }
  return out;
}
