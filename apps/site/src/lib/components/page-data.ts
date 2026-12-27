import type { ComponentDoc } from "@internal/registry-build/component-docs";
import { itemControls, itemPresets } from "@kolamui/registry";
import type { EffectControl, EffectPreset } from "@kolamui/schema";
import type { RegistryItem } from "../registry-items.ts";

/**
 * What one component page and its index card show. Built before the site from the component's
 * folder (props, examples, accessibility) and from the registry this build serves (status), so a
 * component gets a page only when that registry has it: internal items on staging, released ones
 * on production.
 */
export interface ComponentPageData extends ComponentDoc {
  /** "Adds components/ui/dialog.tsx and, if missing, button, drawer and icon." */
  installNote: string;
  /** "Copy prompt": the install command and the files it adds. */
  prompt: string;
  /** The first published version is under 60 days old. */
  isNew: boolean;
  /** An effect's playground controls (`meta.controls`), as the registry serves them. */
  controls?: EffectControl[];
  /** An effect's named presets (`meta.presets`), the first of them its defaults. */
  presets?: EffectPreset[];
}

/** How long a component counts as new after its first published version. */
export const newForDays = 60;

/**
 * True when the item's first published version (`meta.publishedAt`, an ISO date) is under
 * 60 days old on `today`. Items never published have no date and are not new.
 */
export function isNewItem(publishedAt: unknown, today: Date): boolean {
  if (typeof publishedAt !== "string") return false;
  const published = Date.parse(publishedAt);
  if (Number.isNaN(published)) return false;
  const age = today.getTime() - published;
  return age >= 0 && age < newForDays * 24 * 60 * 60 * 1000;
}

/**
 * The pages of the components in a registry index: one per component the index lists, with the
 * index's status. Components the index leaves out (not released on production) get no page.
 */
export function componentPagesFor(
  docs: readonly (ComponentDoc & Pick<ComponentPageData, "installNote" | "prompt">)[],
  index: readonly Pick<RegistryItem, "name" | "kind" | "status" | "meta">[],
  today: Date,
): ComponentPageData[] {
  const served = new Map(
    index
      .filter((item) => item.kind === "component" || item.kind === "hook")
      .map((item) => [item.name, item]),
  );
  return docs.flatMap((doc) => {
    const item = served.get(doc.name);
    if (!item) return [];
    const controls = itemControls(item.meta);
    const presets = itemPresets(item.meta);
    return [
      {
        ...doc,
        status: item.status,
        isNew: isNewItem(item.meta?.publishedAt, today),
        ...(controls ? { controls } : {}),
        ...(presets ? { presets } : {}),
      },
    ];
  });
}
