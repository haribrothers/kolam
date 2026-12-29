export interface MotionItem {
  name: string;
  kind: string;
  status?: string;
  meta?: { family?: string };
}
/** What a person records for each item: the browsers, the phone and the comparison. */
export const columns: string[];
/** The items that need a real phone for the preview too. */
export const heavyItems: string[];
/** The motion items that are out now and weren't before. */
export function releasedItems(before: MotionItem[], now: MotionItem[]): string[];
/** The motion items that turn stable, and so need a real phone. */
export function stableItems(before: MotionItem[], now: MotionItem[]): string[];
/** What a pull request's description lacks for the items it releases or turns stable, a line each. */
export function evidenceProblems(names: string[], body: string, stable?: string[]): string[];
