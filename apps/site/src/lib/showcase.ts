/** A site built with Kolam, as shown on the showcase page. */
export interface ShowcaseEntry {
  name: string;
  url: string;
}

/**
 * The approved showcase entries. The showcase page and its footer link stay hidden until there
 * are enough of them; entries come from content/showcase once the showcase exists.
 */
export const approvedShowcaseEntries: readonly ShowcaseEntry[] = [];
