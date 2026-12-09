"use client";

import { Input } from "@internal/ui/components/input";
import { SidebarGroup, SidebarItem } from "@internal/ui/components/sidebar";
import { useEffect, useRef, useState } from "react";
import { SearchIcon } from "@/components/site/icons";

/** Which pages a menu lists: the components or the effects. */
export type NavSection = "components" | "effects";

const sectionCopy: Record<
  NavSection,
  { label: string; all: string; index: string; base: string; filter: string; noun: string }
> = {
  components: {
    label: "Components",
    all: "All components",
    index: "/docs/components",
    base: "/docs/components",
    filter: "Filter components",
    noun: "components",
  },
  effects: {
    label: "Effects",
    all: "All effects",
    index: "/effects",
    base: "/effects",
    filter: "Filter effects",
    noun: "effects",
  },
};

export interface ComponentNavProps {
  /** The components, grouped by index category, or the effects, grouped by family. */
  section: NavSection;
  groups: { id: string; label: string; items: { name: string; title: string }[] }[];
  current: string;
  /** Called after a link is chosen, such as to close the sheet the menu sits in. */
  onNavigate?: () => void;
}

/**
 * A component or effect page's menu: every page of its section, grouped, with a filter at the top.
 * The current page is marked and scrolled into view, so moving to any other is one click.
 */
export function ComponentNav({ section, groups, current, onNavigate }: ComponentNavProps) {
  const [query, setQuery] = useState("");
  const nav = useRef<HTMLElement>(null);
  const copy = sectionCopy[section];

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
    <nav ref={nav} aria-label={copy.label} className="flex flex-col gap-4">
      <Input
        type="search"
        size="sm"
        aria-label={copy.filter}
        placeholder={copy.filter}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        start={<SearchIcon />}
      />
      <ul>
        <SidebarItem href={copy.index} className="text-accent-text" onClick={onNavigate}>
          {copy.all}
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
              href={`${copy.base}/${item.name}`}
              active={item.name === current}
              onClick={onNavigate}
            >
              {item.title}
            </SidebarItem>
          ))}
        </SidebarGroup>
      ))}
      {shown.length === 0 ? (
        <p className="px-2 text-muted-foreground text-sm">
          No {copy.noun} match "{query.trim()}".
        </p>
      ) : null}
    </nav>
  );
}
