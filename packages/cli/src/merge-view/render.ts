import { resolveHunk } from "@kolamui/registry";
import { type FilePlan, openConflicts } from "../install";
import { canApply, type MergeState, resolvedCount } from "./model";

export interface Paint {
  bold(text: string): string;
  muted(text: string): string;
  added(text: string): string;
  removed(text: string): string;
  conflict(text: string): string;
}

const ansi = (code: string) => (text: string) => `\u001b[${code}m${text}\u001b[0m`;
export const colourPaint: Paint = {
  bold: ansi("1"),
  muted: ansi("2"),
  added: ansi("32"),
  removed: ansi("9;2"),
  conflict: ansi("31"),
};
export const plainPaint: Paint = {
  bold: (t) => t,
  muted: (t) => t,
  added: (t) => t,
  removed: (t) => t,
  conflict: (t) => t,
};

// Strips colour codes to measure the visible width of a line.
// biome-ignore lint/suspicious/noControlCharactersInRegex: matching the escape character is the point
const visible = (text: string) => text.replace(/\u001b\[[0-9;]*m/g, "");
const pad = (text: string, width: number) => {
  const plain = visible(text);
  return plain.length > width
    ? `${plain.slice(0, Math.max(0, width - 1))}…`
    : text + " ".repeat(width - plain.length);
};

function fileSummary(plan: FilePlan): string {
  if (!plan.yours) return `New · ${plan.theirs.toString("utf8").split("\n").length - 1} lines`;
  const conflicts = (plan.hunks ?? []).filter((h) => h.kind === "conflict").length;
  const auto = (plan.hunks ?? []).filter((h) => h.kind === "theirs" || h.kind === "yours").length;
  const parts = [];
  if (conflicts) parts.push(`${conflicts} ${conflicts === 1 ? "conflict" : "conflicts"}`);
  if (auto) parts.push(`${auto} auto-merged`);
  return parts.join(" · ") || "Merged";
}

/**
 * The merge view as text: header with the counter, the run's files, the selected hunk with Yours
 * and Registry side by side (stacked below 100 columns), the Result pane and the key hints.
 */
export function renderMergeView(state: MergeState, columns: number, paint: Paint): string {
  const current = state.hunks[state.selected];
  const plan = current?.plan ?? state.plans[0];
  const to = plan?.entry.item.version ?? "";
  const from = plan?.fromVersion ?? "new";
  const lines: string[] = [];
  const counter = `${resolvedCount(state)} of ${state.total} conflicts resolved`;
  const title = `kolam merge ${plan?.path ?? ""} · ${from} → ${to}`;
  lines.push(
    `${paint.bold(title)}${" ".repeat(Math.max(2, columns - visible(title).length - counter.length))}${counter}`,
  );
  lines.push("");

  const needs = state.plans.filter(
    (p) => openConflicts(p) > 0 || (p.hunks ?? []).some((h) => h.kind === "conflict"),
  ).length;
  lines.push(paint.muted(`${state.plans.length} FILES · ${needs} NEEDS YOU`));
  for (const p of state.plans) {
    const marker = p === plan ? "›" : " ";
    lines.push(
      `${marker} ${pad(p.path.split("/").pop() ?? p.path, 28)} ${paint.muted(fileSummary(p))}`,
    );
  }
  lines.push("");
  lines.push(
    paint.muted(
      "Kolam compares three versions: the version you installed, your edits, and the new one. Lines only one side changed merge on their own.",
    ),
  );
  lines.push("");

  if (current) {
    const { hunk } = current;
    const tag =
      hunk.kind === "conflict"
        ? paint.conflict("Conflict")
        : hunk.kind === "theirs"
          ? "Registry only · auto"
          : "Yours only · auto";
    lines.push(
      `${paint.bold(`@@ -${hunk.yoursStart},${hunk.yours.length} +${hunk.theirsStart},${hunk.theirs.length}`)}  ${hunk.label}  [${tag}]`,
    );
    const yoursCol = [
      "Yours · local edits",
      ...hunk.yours.map((l) => (hunk.kind === "theirs" ? paint.removed(l) : l)),
    ];
    const theirsCol = [
      `Registry · ${to}`,
      ...hunk.theirs.map((l) => (hunk.kind === "yours" ? l : paint.added(l))),
    ];
    if (columns >= 100) {
      const width = Math.floor((columns - 3) / 2);
      for (let i = 0; i < Math.max(yoursCol.length, theirsCol.length); i++) {
        lines.push(`${pad(yoursCol[i] ?? "", width)} │ ${pad(theirsCol[i] ?? "", width)}`);
      }
    } else {
      lines.push(...yoursCol, "", ...theirsCol);
    }
    lines.push("");
    lines.push(paint.muted("Result"));
    const choice = current.plan.choices.get(current.index);
    const result = resolveHunk(hunk, choice, `registry ${to}`);
    lines.push(
      ...result.map((l) => (/^(<<<<<<<|=======|>>>>>>>)/.test(l) ? paint.conflict(l) : l)),
    );
    if (hunk.kind === "conflict" && !choice) lines.push(paint.muted("Choose Mine, Theirs or Both"));
    lines.push("");
    const actions =
      hunk.kind === "conflict" ? "[m] Mine  [t] Theirs  [b] Both" : "[m] Mine  [t] Theirs";
    lines.push(actions);
  }
  lines.push("");
  const apply = canApply(state)
    ? "a Apply merge"
    : paint.muted("a Apply merge (resolve every conflict first)");
  lines.push(
    `j k hunk · m mine · t theirs · b both · e open in $EDITOR · ${apply} · q Quit without changes`,
  );
  return lines.join("\n");
}
