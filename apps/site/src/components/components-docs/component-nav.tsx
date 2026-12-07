"use client";

import { Input } from "@internal/ui/components/input";
import { SidebarGroup, SidebarItem } from "@internal/ui/components/sidebar";
import { useEffect, useRef, useState } from "react";
import { SearchIcon } from "@/components/site/icons";

export interface ComponentNavProps {
  /** Every component, grouped by index category in the index's order. */
  groups: { id: string; label: string; items: { name: string; title: string }[] }[];
  current: string;
  /** Called after a link is chosen, such as to close the sheet the menu sits in. */
  onNavigate?: () => void;
}

/**
 * A component page's menu: every component, grouped by category, with a filter at the top. The
 * current page is marked and scrolled into view, so moving to any other component is one click.
 */
export function ComponentNav({ groups, current, onNavigate }: ComponentNavProps) {
  const [query, setQuery] = useState("");
  const nav = useRef<HTMLElement>(null);

  useEffect(() => {
    nav.current
      ?.querySelector<HTMLElement>('[aria-current="page"]')
      ?.scrollIntoView({ block: "center" });
  }, []);

  const words = query.trim().toLowerCase();
  const shown = groups
    .map((group) => ({
      ...group,
      items: words
        ? group.items.filter((item) => item.title.toLowerCase().includes(words))
        : group.items,
    }))
    .filter((group) => group.items.length > 0);

  return (
    <nav ref={nav} aria-label="Components" className="flex flex-col gap-4">
      <Input
        type="search"
        size="sm"
        aria-label="Filter components"
        placeholder="Filter components"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        start={<SearchIcon />}
      />
      <ul>
        <SidebarItem href="/docs/components" className="text-accent-text" onClick={onNavigate}>
          All components
        </SidebarItem>
      </ul>
      {shown.map((group) => (
        <SidebarGroup
          key={group.id}
          label={<span className="uppercase tracking-wide">{group.label}</span>}
        >
          {group.items.map((item) => (
            <SidebarItem
              key={item.name}
              href={`/docs/components/${item.name}`}
              active={item.name === current}
              onClick={onNavigate}
            >
              {item.title}
            </SidebarItem>
          ))}
        </SidebarGroup>
      ))}
      {shown.length === 0 ? (
        <p className="px-2 text-muted-foreground text-sm">No components match "{query.trim()}".</p>
      ) : null}
    </nav>
  );
}
