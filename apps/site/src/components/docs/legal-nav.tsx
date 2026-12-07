"use client";

import { SidebarGroup, SidebarItem } from "@internal/ui/components/sidebar";

/** The legal pages' sidebar: each page with its path, the current one marked. */
export function LegalNav({
  links,
  current,
}: {
  links: { href: string; title: string }[];
  current: string;
}) {
  return (
    <nav aria-label="Legal pages">
      <SidebarGroup label={<span className="uppercase tracking-wide">Legal</span>}>
        {links.map((link) => (
          <SidebarItem key={link.href} href={link.href} active={link.href === current}>
            <span className="flex items-center justify-between gap-3">
              {link.title}
              <span className="font-mono text-muted-foreground text-xs" aria-hidden="true">
                {link.href}
              </span>
            </span>
          </SidebarItem>
        ))}
      </SidebarGroup>
    </nav>
  );
}
