"use client";

import { SidebarGroup, SidebarItem } from "@internal/ui/components/sidebar";
import { useEffect, useId, useRef } from "react";

export interface GroupedNavGroup {
  id: string;
  label: string;
  /** An item marked `soon` has no page yet: it is listed, not linked. */
  items: { name: string; title: string; badge?: string | undefined; soon?: boolean }[];
}

export interface GroupedNavProps {
  /** The heading over the menu, which also names it: "Effects", "Motion". */
  label: string;
  groups: readonly GroupedNavGroup[];
  /** Where an item's page is: `${base}/${name}`. */
  base: string;
  /** The page whose menu this is. */
  current: string;
  /** Links after the groups, such as "All effects". */
  links: readonly { label: string; href: string }[];
  /** Names in a monospace font, as code. */
  mono?: boolean;
  /** Called after a link is chosen, such as to close the sheet the menu sits in. */
  onNavigate?: () => void;
}

/**
 * A page's menu of groups that open and close, the current page's group open and the page
 * marked, then a few links of the section.
 */
export function GroupedNav({
  label,
  groups,
  base,
  current,
  links,
  mono = false,
  onNavigate,
}: GroupedNavProps) {
  const nav = useRef<HTMLElement>(null);
  const headingId = useId();

  useEffect(() => {
    nav.current
      ?.querySelector<HTMLElement>('[aria-current="page"]')
      ?.scrollIntoView({ block: "nearest" });
  }, []);

  return (
    <nav ref={nav} aria-labelledby={headingId} className="flex flex-col gap-2">
      <p
        id={headingId}
        className="px-2 font-semibold text-muted-foreground text-xs uppercase tracking-wide"
      >
        {label}
      </p>
      {groups.map((group) => (
        <SidebarGroup
          key={group.id}
          collapsible
          defaultOpen={group.items.some((item) => item.name === current)}
          label={group.label}
        >
          {group.items.map((item) =>
            item.soon ? (
              <li
                key={item.name}
                data-slot="sidebar-item"
                data-soon=""
                className="flex min-h-8 items-center justify-between gap-2 px-2 text-muted-foreground text-sm"
              >
                <span className="truncate">{item.title}</span>
                <span className="text-xs">Soon</span>
              </li>
            ) : (
              <SidebarItem
                key={item.name}
                href={`${base}/${item.name}`}
                active={item.name === current}
                badge={item.badge}
                className={mono ? "font-mono" : undefined}
                onClick={onNavigate}
              >
                {item.title}
              </SidebarItem>
            ),
          )}
        </SidebarGroup>
      ))}
      <ul className="mt-2">
        {links.map((link) => (
          <SidebarItem
            key={link.href}
            href={link.href}
            className="text-accent-text"
            onClick={onNavigate}
          >
            {link.label}
          </SidebarItem>
        ))}
      </ul>
    </nav>
  );
}
