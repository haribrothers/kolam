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

/** Each page inside a folder that has its own page, by URL, with that folder's page. */
function folderPages(nodes: readonly Node[], owner?: Item, found = new Map<string, Item>()) {
  for (const node of nodes) {
    if (node.type === "page" && owner) found.set(node.url, owner);
    if (node.type !== "folder") continue;
    const index = (node as Folder).index as Item | undefined;
    if (index && owner) found.set(index.url, owner);
    // Pages keep the outermost folder, so Previous leaves a nested group in one step.
    folderPages(node.children, owner ?? index, found);
  }
  return found;
}

/**
 * The pages before and after a page in sidebar order, for the Previous and Next cards. Links in
 * the sidebar that aren't docs pages, such as "All components", are skipped. Previous never goes
 * into another folder: after a folder's pages it is the folder's own page, not the last page
 * inside it.
 */
export function neighbours(tree: Root, url: string): { previous?: Item; next?: Item } {
  const pages = pagesInOrder(tree.children).filter((page) => page.$ref !== undefined);
  const index = pages.findIndex((page) => page.url === url);
  if (index === -1) return {};
  const owners = folderPages(tree.children);
  const before = pages[index - 1];
  const owner = before ? owners.get(before.url) : undefined;
  const previous = owner && owner.url !== url && owners.get(url) !== owner ? owner : before;
  return { previous, next: pages[index + 1] };
}
