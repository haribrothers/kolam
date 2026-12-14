import {
  type BuiltInIconPackId,
  iconPackIds,
  iconPackInfo,
  missingIcons,
} from "@kolamui/icons/data";
import type { KolamJson } from "@kolamui/schema";

type IconConfig = Pick<KolamJson, "iconLibrary" | "iconMap" | "iconStyle" | "customIconPack"> & {
  aliases: Pick<KolamJson["aliases"], "lib">;
};

/** The ready-made packs `kolam icons use` takes, in the order the docs list them. */
export const builtInPacks = iconPackIds.filter((id): id is BuiltInIconPackId => id !== "custom");

/** Where `kolam icons add-pack` writes a custom pack's components, as an import path. */
export const customPackModule = (lib: string, name: string) => `${lib}/icons/${name}`;

/** The pack that draws names a custom pack lacks: its `fallback`, Lucide by default. */
export function fallbackPack(config: Pick<KolamJson, "customIconPack">): BuiltInIconPackId {
  return config.customIconPack?.fallback ?? "lucide";
}

/** A pack's name as messages write it; a custom pack goes by its own name. */
export function packLabel(config: Pick<KolamJson, "iconLibrary" | "customIconPack">): string {
  if (config.iconLibrary === "custom") return config.customIconPack?.name ?? "your pack";
  return iconPackInfo(config.iconLibrary).label;
}

/**
 * The npm packages a project on this pack needs: @kolamui/icons, which brings Lucide for the
 * fallback, and the pack's own package (a custom pack's fallback pack's).
 */
export function iconPackPackages(config: Pick<KolamJson, "iconLibrary" | "customIconPack">) {
  const pack = config.iconLibrary === "custom" ? fallbackPack(config) : config.iconLibrary;
  return ["@kolamui/icons", ...iconPackInfo(pack).packages];
}

/** The line of the icon file that imports the pack. */
const packLine = /^import \{ (?:[a-z]+ as )?pack \} from "[^"\n]+";$/m;
const styleLine = /^const iconStyle: string \| undefined = .*;$/m;
const mapLine = /^const iconMap: IconMap = .*;$/m;

/** Whether a file is the project's icon file: it imports the pack on the line the CLI owns. */
export function isIconFile(source: string): boolean {
  return packLine.test(source);
}

/**
 * The icon transform: the icon file's pack import, `iconStyle` and `iconMap` lines become the
 * project's settings from kolam.json. Other files are left as they are.
 */
export function applyIconSettings(source: string, config: IconConfig): string {
  if (!isIconFile(source)) return source;
  const custom = config.iconLibrary === "custom" && config.customIconPack;
  const pack = custom
    ? `import { pack } from "${customPackModule(config.aliases.lib, config.customIconPack?.name ?? "")}";`
    : `import { ${config.iconLibrary === "custom" ? "lucide" : config.iconLibrary} as pack } from "@kolamui/icons/${config.iconLibrary === "custom" ? "lucide" : config.iconLibrary}";`;
  const style = config.iconStyle === undefined ? "undefined" : JSON.stringify(config.iconStyle);
  return source
    .replace(packLine, pack)
    .replace(styleLine, `const iconStyle: string | undefined = ${style};`)
    .replace(mapLine, `const iconMap: IconMap = ${JSON.stringify(config.iconMap ?? {})};`);
}

/** Whether a ready-made pack draws a name; names outside the Kolam set are never in one. */
export function packHas(pack: BuiltInIconPackId, name: string, kolamNames: ReadonlySet<string>) {
  return kolamNames.has(name) && !(missingIcons[pack] as readonly string[]).includes(name);
}
