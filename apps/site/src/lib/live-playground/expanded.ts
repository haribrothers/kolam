/**
 * An item's expanded playground, the full-width page at `<item page>/playground`, and the way its
 * settings get back to the item's page. Expand and Close carry them in their addresses. The
 * browser's Back has no such address, so the expanded page leaves its latest settings in the tab's
 * session storage, under a mark Expand put on the item page's history entry: only going back to
 * that very entry picks them up, never a later visit.
 */

/** The last part of an expanded page's address. No preset or item can have this name. */
export const expandedSegment = "playground";

const withQuery = (path: string, query: string) => (query ? `${path}?${query}` : path);

/** The expanded page of the item at `path`, with these settings. */
export const expandedHref = (path: string, query: string) =>
  withQuery(`${path}/${expandedSegment}`, query);

/** The item's own page, with these settings. */
export const itemHref = withQuery;

const markKey = "kolamExpanded";
const storageKey = (mark: string) => `kolam-expanded-${mark}`;
const openedKey = "kolam-expanded-opened";

/** Session storage, which a browser can block: then Back shows the settings Expand left with. */
function storage<T>(use: (store: Storage) => T): T | undefined {
  try {
    return use(window.sessionStorage);
  } catch {
    return undefined;
  }
}

/** The mark on this history entry, if Expand was activated here. */
function currentMark(): string | undefined {
  const state: unknown = window.history.state;
  if (typeof state !== "object" || state === null || !(markKey in state)) return undefined;
  const mark = (state as Record<string, unknown>)[markKey];
  return typeof mark === "string" ? mark : undefined;
}

/**
 * Marks the item page's history entry as Expand opens, and names the mark to the expanded page. A
 * click that opens a new tab leaves this entry as it is, so it marks nothing.
 */
export function markExpanded(event: {
  button: number;
  metaKey: boolean;
  ctrlKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
}): void {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
    return;
  }
  const mark = `${Date.now()}`;
  const { pathname } = window.location;
  window.history.replaceState({ ...window.history.state, [markKey]: mark }, "");
  storage((store) => store.setItem(openedKey, JSON.stringify({ mark, path: pathname })));
}

/** On the expanded page: keeps the latest settings for the browser's Back. */
export function keepForBack(itemPath: string, query: string): void {
  storage((store) => {
    const opened = JSON.parse(store.getItem(openedKey) ?? "{}") as { mark?: string; path?: string };
    if (opened.mark && opened.path === itemPath) store.setItem(storageKey(opened.mark), query);
  });
}

/**
 * On the item's page: when the browser's Back brought it here from its expanded page, puts the
 * settings left there in this page's address, ready to be read. Asked again, it does nothing.
 */
export function restoreFromBack(): void {
  const mark = currentMark();
  if (!mark) return;
  const query = storage((store) => {
    const kept = store.getItem(storageKey(mark));
    store.removeItem(storageKey(mark));
    return kept;
  });
  if (query === null || query === undefined) return;
  const { pathname, hash } = window.location;
  const { [markKey]: _used, ...state } = window.history.state as Record<string, unknown>;
  window.history.replaceState(state, "", `${withQuery(pathname, query)}${hash}`);
}
