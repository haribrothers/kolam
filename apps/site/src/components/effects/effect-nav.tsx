"use client";

import { GroupedNav } from "@/components/components-docs/grouped-nav";
import type { PageNavGroups } from "@/lib/components/catalog";

export interface EffectNavProps {
  /** The effects, grouped by family. */
  groups: PageNavGroups;
  /** The effect whose page this is. */
  current: string;
  /** Called after a link is chosen, such as to close the sheet the menu sits in. */
  onNavigate?: () => void;
}

const links = [{ label: "All effects", href: "/effects" }];

/**
 * An effect page's menu, under "EFFECTS": each family as a group that opens and closes, the
 * current effect's family open, then "All effects".
 */
export function EffectNav({ groups, current, onNavigate }: EffectNavProps) {
  return (
    <GroupedNav
      label="Effects"
      groups={groups}
      base="/effects"
      current={current}
      links={links}
      onNavigate={onNavigate}
    />
  );
}
