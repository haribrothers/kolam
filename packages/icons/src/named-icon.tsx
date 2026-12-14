import type { KolamIconName } from "./data";
import { type IconProps, renderIcon, resolveIcon, useIconSettings, warnMissing } from "./frame";
import type { Drawing } from "./types";

export type NamedIconProps = Omit<IconProps, "name">;

/**
 * One icon as its own component, such as `Calendar`. It draws with the pack an IconProvider
 * sets, falling back to the Lucide drawing it carries, so importing it bundles only that icon.
 */
export function namedIcon(name: KolamIconName, lucide: Drawing) {
  // biome-ignore lint/correctness/noComponentHookFactories: one component per named export, made once at module load.
  function NamedIcon(props: NamedIconProps) {
    const settings = useIconSettings();
    const resolved = resolveIcon(name, settings, (wanted) =>
      wanted === name ? lucide : undefined,
    );
    if (resolved.lucideFallback && settings.pack) warnMissing(name, settings.pack.label);
    return renderIcon(name, resolved, settings, props);
  }
  NamedIcon.displayName = `Icon(${name})`;
  return NamedIcon;
}
