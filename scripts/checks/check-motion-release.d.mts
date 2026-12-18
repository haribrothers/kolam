export interface MotionItem {
  name: string;
  kind: string;
  status?: string;
  meta?: { family?: string };
}
/** What a person records for each item: the browsers, the phone and the comparison. */
export const columns: string[];
/** The motion items that are out now and weren't before. */
export function releasedItems(before: MotionItem[], now: MotionItem[]): string[];
/** What a pull request's description lacks for the items it releases, a line each. */
export function evidenceProblems(names: string[], body: string): string[];
