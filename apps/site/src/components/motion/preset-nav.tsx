"use client";

import { GroupedNav } from "@/components/components-docs/grouped-nav";

import type { PresetNavGroup } from "@/lib/preset-page";

export interface PresetNavProps {
  /** The presets, by group. */
  groups: readonly PresetNavGroup[];
  /** The preset whose page this is. */
  current: string;
  /** Called after a link is chosen, such as to close the sheet the menu sits in. */
  onNavigate?: () => void;
}

const links = [
  { label: "All presets", href: "/motion" },
  { label: "Motion docs", href: "/docs/motion" },
];

/**
 * A preset page's menu, under "MOTION": the groups Enter, Exit, Layout, Attention and Kolam, the
 * current preset's group open, then "All presets" and "Motion docs".
 */
export function PresetNav({ groups, current, onNavigate }: PresetNavProps) {
  return (
    <GroupedNav
      label="Motion"
      groups={groups}
      base="/motion"
      current={current}
      links={links}
      mono
      onNavigate={onNavigate}
    />
  );
}
