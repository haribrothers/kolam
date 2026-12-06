"use client";

import { SidebarGroup, SidebarItem } from "@internal/ui/components/sidebar";

export interface ComponentNavProps {
  /** The category's label, such as "Overlays"; none for a page without a category. */
  category: string | undefined;
  items: { name: string; title: string }[];
  current: string;
  /** Called after a link is chosen, such as to close the sheet the menu sits in. */
  onNavigate?: () => void;
}

/** A component page's menu: the other components of its category and "All components". */
export function ComponentNav({ category, items, current, onNavigate }: ComponentNavProps) {
  return (
    <nav aria-label="Components" className="flex flex-col gap-4">
      {category ? (
        <SidebarGroup label={<span className="uppercase tracking-wide">{category}</span>}>
          {items.map((item) => (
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
      ) : null}
      <ul>
        <SidebarItem href="/docs/components" className="text-accent-text" onClick={onNavigate}>
          All components
        </SidebarItem>
      </ul>
    </nav>
  );
}
