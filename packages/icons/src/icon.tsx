import { type BuiltInIconPackId, iconPackInfo } from "./data";
import { type IconProps, renderIcon, resolveIcon, useIconSettings, warnMissing } from "./frame";
import { lucide } from "./lucide";
import type { Drawing, IconPack, IconSettings } from "./types";

const lucideOf = (name: string) => lucide.drawings[name];

/**
 * An icon by Kolam name: `<Icon name="calendar" />`. The pack comes from the nearest
 * IconProvider (Lucide without one); a name the pack lacks is drawn by Lucide, with one warning
 * per name in development. Without `label` it is hidden from assistive tech.
 */
export function Icon({ name, ...props }: IconProps) {
  return <ProjectIcon name={name} settings={{}} {...props} />;
}

function ProjectIcon({ name, settings: own, ...props }: IconProps & { settings: IconSettings }) {
  const settings = useIconSettings(own);
  const resolved = resolveIcon(name, settings, lucideOf);
  if (resolved.lucideFallback && settings.pack) warnMissing(name, settings.pack.label);
  return renderIcon(name, resolved, settings, props);
}

/**
 * The project's `<Icon>`, bound to its pack, `iconStyle` and `iconMap` from kolam.json. An
 * IconProvider around it still wins, so a page can preview another pack.
 */
export function createIcon(settings: IconSettings) {
  // biome-ignore lint/correctness/noComponentHookFactories: called once per project, at module load of its icon file.
  function KolamIcon(props: IconProps) {
    return <ProjectIcon settings={settings} {...props} />;
  }
  KolamIcon.displayName = "Icon";
  return KolamIcon;
}

/**
 * A pack made from the project's own drawings, such as the files `kolam icons add-pack` writes.
 * Names it lacks come from `fallback`, then from Lucide.
 */
export function createCustomPack(
  name: string,
  drawings: Readonly<Record<string, Drawing>>,
  fallback?: IconPack,
): IconPack {
  return { id: name, label: name, stroke: false, drawings, ...(fallback ? { fallback } : {}) };
}

/** The label of a ready-made pack, such as "Remix Icon". */
export function packLabel(id: BuiltInIconPackId): string {
  return iconPackInfo(id).label;
}
