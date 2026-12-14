import { createContext, type ReactNode, type SVGProps, useContext } from "react";
import { directionalIcons, type KolamIconName } from "./data";
import type { Drawing, IconPack, IconSettings } from "./types";

/**
 * Names a project's own pack adds, so `<Icon name>` accepts them too. A custom pack's generated
 * index adds its names here with `declare module "@kolamui/icons"`.
 */
// biome-ignore lint/suspicious/noEmptyInterface: filled in by declaration merging.
export interface CustomIconNames {}

/** Any name `<Icon>` accepts: a Kolam name, or a name the project's own pack adds. */
export type IconName = KolamIconName | Extract<keyof CustomIconNames, string>;

/** sm 14 px, md 16 px (the size inside controls), lg 20 px: the `icon-*` tokens. */
export const iconSizes = { sm: 14, md: 16, lg: 20 } as const;

export type IconSize = keyof typeof iconSizes;

/** The line width of every stroke drawing unless `strokeWidth` says otherwise. */
export const defaultStrokeWidth = 2;

export interface IconProps extends Omit<SVGProps<SVGSVGElement>, "ref" | "name" | "children"> {
  /** The Kolam name, such as `calendar`. The project's pack draws it. */
  name: IconName;
  /** sm 14 px, md 16 px (default), lg 20 px, or a number of px. */
  size?: IconSize | number;
  /** Names the icon for assistive tech. Without it the icon is decoration and hidden. */
  label?: string;
  /** The line width of stroke drawings, 2 by default. Filled drawings ignore it. */
  strokeWidth?: number;
}

const IconSettingsContext = createContext<IconSettings>({});

/** Sets the pack, its style and the name map for every icon inside it. */
export function IconProvider({ children, ...settings }: IconSettings & { children?: ReactNode }) {
  return <IconSettingsContext value={settings}>{children}</IconSettingsContext>;
}

/** The settings of the nearest IconProvider, merged over `own`. */
export function useIconSettings(own: IconSettings = {}): IconSettings {
  const context = useContext(IconSettingsContext);
  return {
    pack: context.pack ?? own.pack,
    iconStyle: context.iconStyle ?? own.iconStyle,
    map: context.map ?? own.map,
  };
}

export interface ResolvedIcon {
  /** The drawing to render; undefined when no pack, not even Lucide, has the name. */
  drawing: Drawing | undefined;
  /** The id of the pack that draws it. */
  pack: string;
  /** The pack's name, for messages. */
  label: string;
  /** Whether it is stroke-based. */
  stroke: boolean;
  /** True when the chosen pack lacks the name and Lucide draws it instead. */
  lucideFallback: boolean;
}

const lucideInfo = { id: "lucide", label: "Lucide", stroke: true } as const;

function lookUp(pack: IconPack, name: string): { drawing: Drawing; from: IconPack } | undefined {
  const own = pack.drawings[name];
  if (own) return { drawing: own, from: pack };
  const inFallback = pack.fallback?.drawings[name];
  if (inFallback && pack.fallback) return { drawing: inFallback, from: pack.fallback };
  return undefined;
}

/**
 * Which drawing a name gets: the pack's drawing of its `iconMap` target, else the pack's own
 * drawing (or, for a custom pack, its fallback pack's), else Lucide's. A map target the pack
 * lacks falls back to Lucide's drawing of the original name.
 */
export function resolveIcon(
  name: string,
  settings: IconSettings,
  lucide: (name: string) => Drawing | undefined,
): ResolvedIcon {
  const { pack, map } = settings;
  const fromLucide = (fellBack: boolean): ResolvedIcon => ({
    drawing: lucide(name),
    pack: lucideInfo.id,
    label: lucideInfo.label,
    stroke: true,
    lucideFallback: fellBack,
  });
  if (!pack || pack.id === "lucide") {
    const target = map?.[name];
    const mapped = target ? lucide(target) : undefined;
    if (mapped) return { ...fromLucide(false), drawing: mapped };
    return fromLucide(false);
  }
  const target = map?.[name];
  const found = lookUp(pack, target ?? name);
  if (!found) return fromLucide(true);
  return {
    drawing: found.drawing,
    pack: found.from.id,
    label: found.from.label,
    stroke: found.from.stroke,
    lucideFallback: found.from.id === "lucide" && pack.id !== "lucide",
  };
}

const warned = new Set<string>();

function isDevelopment(): boolean {
  try {
    return process.env.NODE_ENV !== "production";
  } catch {
    return false;
  }
}

/** Warns once per name, in development only, that a pack lacks it and Lucide draws it. */
export function warnMissing(name: string, packLabel: string): void {
  if (warned.has(name) || !isDevelopment()) return;
  warned.add(name);
  console.warn(
    `@kolamui/icons: "${name}" isn't in ${packLabel}. Using Lucide for it. Map it to another icon with "iconMap" in kolam.json.`,
  );
}

/** For tests: forget which names were warned about. */
export function resetIconWarnings(): void {
  warned.clear();
}

// Direction icons turn round in right-to-left text. The rule is hoisted into the head once.
const mirrorCss = "[data-icon-mirror]:dir(rtl){transform:scaleX(-1)}";

/** Renders a resolved icon with Kolam's size, accessibility and direction rules. */
export function renderIcon(
  name: string,
  resolved: ResolvedIcon,
  settings: IconSettings,
  { size = "md", label, strokeWidth = defaultStrokeWidth, ...props }: Omit<IconProps, "name">,
): ReactNode {
  const px = typeof size === "number" ? size : iconSizes[size];
  const mirror = directionalIcons.has(name as KolamIconName);
  const a11y = label
    ? ({ role: "img", "aria-label": label } as const)
    : ({ "aria-hidden": true } as const);
  const Drawn = resolved.drawing;
  const common = {
    "data-slot": "icon",
    "data-icon": name,
    "data-pack": resolved.pack,
    ...(mirror ? { "data-icon-mirror": "" } : {}),
    focusable: "false" as const,
    ...a11y,
    ...props,
  };
  return (
    <>
      {mirror ? (
        <style href="kolam-icons-mirror" precedence="default">
          {mirrorCss}
        </style>
      ) : null}
      {Drawn ? (
        <Drawn size={px} strokeWidth={strokeWidth} iconStyle={settings.iconStyle} {...common} />
      ) : (
        // A name no pack has keeps its space, so the layout doesn't jump.
        <svg width={px} height={px} viewBox="0 0 24 24" {...common} />
      )}
    </>
  );
}
