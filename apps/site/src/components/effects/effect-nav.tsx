"use client";

import { SidebarGroup, SidebarItem } from "@internal/ui/components/sidebar";
import { useEffect, useId, useRef } from "react";
import type { PageNavGroups } from "@/lib/components/catalog";

export interface EffectNavProps {
  /** The effects, grouped by family. */
  groups: PageNavGroups;
  /** The effect whose page this is. */
  current: string;
  /** Called after a link is chosen, such as to close the sheet the menu sits in. */
  onNavigate?: () => void;
}

/**
 * An effect page's menu, under "EFFECTS": each family as a group that opens and closes, the
 * current effect's family open, then "All effects".
 */
export function EffectNav({ groups, current, onNavigate }: EffectNavProps) {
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
        Effects
      </p>
      {groups.map((group) => (
        <SidebarGroup
          key={group.id}
          collapsible
          defaultOpen={group.items.some((item) => item.name === current)}
          label={group.label}
        >
          {group.items.map((item) => (
            <SidebarItem
              key={item.name}
              href={`/effects/${item.name}`}
              active={item.name === current}
              onClick={onNavigate}
            >
              {item.title}
            </SidebarItem>
          ))}
        </SidebarGroup>
      ))}
      <ul className="mt-2">
        <SidebarItem href="/effects" className="text-accent-text" onClick={onNavigate}>
          All effects
        </SidebarItem>
      </ul>
    </nav>
  );
}
