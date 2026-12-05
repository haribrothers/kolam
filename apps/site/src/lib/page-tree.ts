import type { Folder, Item, Node, Root } from "fumadocs-core/page-tree";

/** A sidebar group: the heading of a separator and the items under it. */
export interface SidebarSection {
  title: string | undefined;
  nodes: Node[];
}

const text = (name: unknown): string | undefined =>
  typeof name === "string" ? name : name == null ? undefined : String(name);

function contains(node: Node, url: string): boolean {
  if (node.type === "page") return node.url === url;
  if (node.type === "folder") {
    return node.index?.url === url || node.children.some((child) => contains(child, url));
  }
  return false;
}

/** Splits the root of the tree into groups at each separator, leaving out empty groups. */
export function sidebarSections(tree: Root): SidebarSection[] {
  const sections: SidebarSection[] = [];
  let section: SidebarSection = { title: undefined, nodes: [] };
  for (const node of tree.children) {
    if (node.type === "separator") {
      sections.push(section);
      section = { title: text(node.name), nodes: [] };
    } else {
      section.nodes.push(node);
    }
  }
  sections.push(section);
  return sections.filter((s) => s.nodes.length > 0);
}

/**
 * The breadcrumb above a page's title: "Docs", the page's sidebar group, and the folder it sits
 * in when it isn't that folder's own page.
 */
export function breadcrumbFor(tree: Root, url: string): { label: string; href?: string }[] {
  const crumbs: { label: string; href?: string }[] = [{ label: "Docs", href: "/docs" }];
  for (const section of sidebarSections(tree)) {
    const node = section.nodes.find((candidate) => contains(candidate, url));
    if (!node) continue;
    if (section.title) crumbs.push({ label: section.title });
    if (node.type === "folder" && node.index?.url !== url) {
      const label = text(node.name);
      if (label) crumbs.push({ label, href: node.index?.url });
    }
    break;
  }
  return crumbs;
}

/** Every page in sidebar order: a folder's own page comes before the pages inside it. */
export function pagesInOrder(nodes: readonly Node[]): Item[] {
  const pages: Item[] = [];
  for (const node of nodes) {
    if (node.type === "page") pages.push(node);
    else if (node.type === "folder") {
      if ((node as Folder).index) pages.push((node as Folder).index as Item);
      pages.push(...pagesInOrder(node.children));
    }
  }
  return pages;
}

/**
 * The pages before and after a page in sidebar order, for the Previous and Next cards. Links in
 * the sidebar that aren't docs pages, such as "All components", are skipped.
 */
export function neighbours(tree: Root, url: string): { previous?: Item; next?: Item } {
  const pages = pagesInOrder(tree.children).filter((page) => page.$ref !== undefined);
  const index = pages.findIndex((page) => page.url === url);
  if (index === -1) return {};
  return { previous: pages[index - 1], next: pages[index + 1] };
}
