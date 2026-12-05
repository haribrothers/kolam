import type { Choice, Hunk } from "@kolamui/registry";
import { type FilePlan, openConflicts } from "../install";

/** A hunk the merge view shows: a conflict, or a change that merged on its own. */
export interface HunkRef {
  plan: FilePlan;
  index: number;
  hunk: Hunk;
}

export interface MergeState {
  plans: FilePlan[];
  hunks: HunkRef[];
  selected: number;
  /** Total conflicts in the run, for "N of M conflicts resolved". */
  total: number;
  done: "apply" | "quit" | null;
}

/** Hunks worth showing: conflicts and one-sided changes, in file order. */
export function createState(plans: FilePlan[]): MergeState {
  const hunks: HunkRef[] = [];
  for (const plan of plans) {
    (plan.hunks ?? []).forEach((hunk, index) => {
      if (hunk.kind === "conflict" || hunk.kind === "theirs" || hunk.kind === "yours") {
        hunks.push({ plan, index, hunk });
      }
    });
  }
  const total = hunks.filter((h) => h.hunk.kind === "conflict").length;
  const firstConflict = hunks.findIndex((h) => h.hunk.kind === "conflict");
  return { plans, hunks, selected: Math.max(0, firstConflict), total, done: null };
}

export function resolvedCount(state: MergeState): number {
  return state.total - state.plans.reduce((n, plan) => n + openConflicts(plan), 0);
}

export function canApply(state: MergeState): boolean {
  return resolvedCount(state) === state.total;
}

/**
 * The view's keys: j/k move between hunks across files; m, t and b choose Mine, Theirs or Both
 * for a conflict (auto hunks take only Mine or Theirs); a applies once every conflict has a
 * choice; q quits without changes.
 */
export function press(state: MergeState, key: string): MergeState {
  const current = state.hunks[state.selected];
  switch (key) {
    case "j":
    case "down":
      return { ...state, selected: Math.min(state.hunks.length - 1, state.selected + 1) };
    case "k":
    case "up":
      return { ...state, selected: Math.max(0, state.selected - 1) };
    case "m":
    case "t":
    case "b": {
      if (!current || current.plan.manual !== undefined) return state;
      const choice: Choice = key === "m" ? "mine" : key === "t" ? "theirs" : "both";
      if (choice === "both" && current.hunk.kind !== "conflict") return state;
      current.plan.choices.set(current.index, choice);
      return { ...state };
    }
    case "a":
      return canApply(state) ? { ...state, done: "apply" } : state;
    case "q":
    case "ctrl-c":
      return { ...state, done: "quit" };
    default:
      return state;
  }
}
