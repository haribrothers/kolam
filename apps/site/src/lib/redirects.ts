import { blockRedirects, type IndexItem } from "./block-redirects.ts";
import { movedLibraryPages, movedPlaygrounds } from "./motion-library.ts";

/**
 * Pages that moved or took a new name, and their Markdown copies. The host reads them from
 * `_redirects`, which the build writes, and `next dev` from next.config.ts.
 */
export function siteRedirects(items: readonly IndexItem[]) {
  const pages = Object.entries(movedLibraryPages).flatMap(([source, destination]) => [
    [source, destination] as const,
    [`${source}.md`, `${destination}.md`] as const,
  ]);
  return [
    ...[...pages, ...Object.entries(movedPlaygrounds)].map(([source, destination]) => ({
      source,
      destination,
      permanent: true,
    })),
    ...blockRedirects(items),
  ];
}
