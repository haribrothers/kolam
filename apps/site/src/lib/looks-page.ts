import type { Root } from "fumadocs-core/page-tree";
import { source } from "./source.ts";

/** Where the looks showcase lives. */
export const looksPageUrl = "/docs/looks";

/**
 * The looks showcase ships with the "Theming and tokens" page that links to it: a build that
 * leaves that page out leaves the showcase out too.
 */
export function showsLooksPage(): boolean {
  return source.getPage(["theming"]) !== undefined;
}

/** The docs sidebar's tree without the showcase's link, in a build that leaves it out. */
export function withLooksLink(tree: Root, shown = showsLooksPage()): Root {
  if (shown) return tree;
  return {
    ...tree,
    children: tree.children.filter((node) => !(node.type === "page" && node.url === looksPageUrl)),
  };
}
