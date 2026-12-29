"use client";

import { SidebarGroup, SidebarItem, SidebarSubItem } from "@internal/ui/components/sidebar";
import type { Item, Node, Root } from "fumadocs-core/page-tree";
import { usePathname } from "next/navigation";
import { sidebarSections } from "@/lib/page-tree";
import type { Release } from "@/lib/release";

export interface DocsSidebarProps {
  tree: Root;
  /** The release stage of each page, by URL; preview pages get a label. */
  releases: Record<string, Release>;
  /** Called after a link is chosen, such as to close the sheet the sidebar sits in. */
  onNavigate?: () => void;
}

const label = (name: unknown) => (typeof name === "string" ? name : String(name ?? ""));

/** An item whose name can run to a second line, so the Preview label never cuts it short. */
const wrappingItem = "h-auto min-h-8 py-1.5";
const itemLabel = (name: unknown) => <span className="whitespace-normal">{label(name)}</span>;

/** The docs sidebar: groups in page tree order, the current page marked. */
export function DocsSidebar({ tree, releases, onNavigate }: DocsSidebarProps) {
  const pathname = usePathname() ?? "";
  const badge = (url: string | undefined) =>
    url && releases[url] === "preview" ? "Preview" : undefined;

  const item = (node: Node) => {
    if (node.type === "separator") return null;
    if (node.type === "page") {
      return (
        <SidebarItem
          key={node.url}
          href={node.url}
          active={pathname === node.url}
          badge={badge(node.url)}
          onClick={onNavigate}
          className={`${wrappingItem} ${node.$ref === undefined ? "text-accent-text" : ""}`}
        >
          {itemLabel(node.name)}
        </SidebarItem>
      );
    }
    const pages = node.children.filter((child): child is Item => child.type === "page");
    return (
      <SidebarItem
        key={node.$id ?? label(node.name)}
        href={node.index?.url}
        active={node.index ? pathname === node.index.url : false}
        badge={badge(node.index?.url)}
        onClick={onNavigate}
        className={wrappingItem}
        subItems={
          pages.length > 0
            ? pages.map((child) => (
                <SidebarSubItem
                  key={child.url}
                  href={child.url}
                  active={pathname === child.url}
                  onClick={onNavigate}
                >
                  {label(child.name)}
                </SidebarSubItem>
              ))
            : undefined
        }
      >
        {itemLabel(node.name)}
      </SidebarItem>
    );
  };

  return (
    <nav aria-label="Docs" className="flex flex-col gap-6">
      {sidebarSections(tree).map((section) => (
        <SidebarGroup
          key={section.title ?? "pages"}
          label={<span className="uppercase tracking-wide">{section.title}</span>}
        >
          {section.nodes.map(item)}
        </SidebarGroup>
      ))}
    </nav>
  );
}
