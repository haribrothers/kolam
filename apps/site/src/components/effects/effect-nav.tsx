"use client";

import { GroupedNav } from "@/components/components-docs/grouped-nav";
import type { PageNavGroups } from "@/lib/components/catalog";
import { type LibraryPageId, libraryPages } from "@/lib/motion-library";

export interface EffectNavProps {
  /** The library page whose items the menu lists. */
  section: LibraryPageId;
  /** Its items, grouped by family. */
  groups: PageNavGroups;
  /** The item whose page this is. */
  current: string;
  /** Called after a link is chosen, such as to close the sheet the menu sits in. */
  onNavigate?: () => void;
}

/**
 * The menu beside an effect's, background's or interaction's page: each family of its section as
 * a group that opens and closes, the current item's family open, then "All effects".
 */
export function EffectNav({ section, groups, current, onNavigate }: EffectNavProps) {
  const { title, href, many } = libraryPages[section];
  return (
    <GroupedNav
      label={title}
      groups={groups}
      base={href}
      current={current}
      links={[{ label: `All ${many}`, href }]}
      onNavigate={onNavigate}
    />
  );
}
