"use client";

import { Tabs, TabsList, TabsTab } from "@internal/ui/components/tabs";
import Link from "next/link";

export interface SectionTabsProps {
  /** The group's name, for screen readers: "Graphics". */
  label: string;
  pages: readonly { label: string; href: string }[];
  /** The address of the page being shown. */
  current: string;
}

/** Links between the pages of one header group, drawn as tabs with the current page selected. */
export function SectionTabs({ label, pages, current }: SectionTabsProps) {
  return (
    <Tabs value={current} activationMode="manual" data-slot="section-tabs">
      <TabsList aria-label={`${label} pages`} className="min-w-full">
        {pages.map((page) => (
          <TabsTab
            key={page.href}
            value={page.href}
            render={
              <Link href={page.href} aria-current={page.href === current ? "page" : undefined} />
            }
          >
            {page.label}
          </TabsTab>
        ))}
      </TabsList>
    </Tabs>
  );
}
