/** The browser test files that draw. */
export const drawnTests: RegExp;
export interface Items {
  moving: Set<string>;
  known: Set<string>;
}
/** The items that move, with every item they are made from or shown with, and all items. */
export function movingItems(root?: string): Items;
/** The changed files that might change something that moves. */
export function reasonsToDraw(files: string[], items?: Items): string[];
