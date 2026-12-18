"use client";

import { NativeSelect } from "@internal/ui/components/native-select";
import { SidebarGroup, SidebarItem } from "@internal/ui/components/sidebar";
import { useRouter } from "next/navigation";
import { type ReactNode, useId } from "react";
import type { BlockNavGroup } from "@/lib/blocks";

/**
 * The gallery's content beside its sidebar: every topic and category with its number of blocks,
 * the current one marked. Under 1024 px the sidebar is a "Categories" select above the content.
 */
export function BlocksLayout({
  groups,
  current,
  children,
}: {
  groups: readonly BlockNavGroup[];
  /** The address of the page it is on. */
  current: string;
  children: ReactNode;
}) {
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-10">
      <nav
        aria-label="Blocks"
        className="top-20 hidden max-h-[calc(100dvh-6rem)] flex-col gap-4 overflow-y-auto lg:sticky lg:flex"
      >
        {groups.map((group) => (
          <SidebarGroup
            key={group.label}
            label={group.label}
            className="**:data-[slot=badge]:bg-transparent **:data-[slot=badge]:text-muted-foreground"
          >
            {group.links.map((link) => (
              <SidebarItem
                key={link.href}
                href={link.href}
                active={link.href === current}
                badge={link.count}
              >
                {link.label}
              </SidebarItem>
            ))}
          </SidebarGroup>
        ))}
      </nav>
      <CategoriesSelect groups={groups} current={current} />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

function CategoriesSelect({
  groups,
  current,
}: {
  groups: readonly BlockNavGroup[];
  current: string;
}) {
  const router = useRouter();
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5 sm:max-w-xs lg:hidden">
      <label htmlFor={id} className="font-medium text-foreground text-sm">
        Categories
      </label>
      <NativeSelect
        id={id}
        value={current}
        onChange={(event) => router.push(event.currentTarget.value)}
      >
        {groups.map((group) => (
          <optgroup key={group.label} label={group.label}>
            {group.links.map((link) => (
              <option key={link.href} value={link.href}>
                {`${link.label} (${link.count})`}
              </option>
            ))}
          </optgroup>
        ))}
      </NativeSelect>
    </div>
  );
}
