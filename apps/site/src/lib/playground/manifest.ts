import type { SiteEnvironment } from "../release.ts";

/**
 * What the playground needs to know about the registry this build serves, recorded before the
 * site builds (scripts/playground-data.ts). The page reads it at build time; item files and theme
 * stylesheets are fetched by the browser only once the playground opens.
 */
export interface PlaygroundManifest {
  /** False when the served registry lacks a starter component: the page is then left out. */
  available: boolean;
  /** Where the browser reads `<name>.json` items from. */
  registry: string;
  /** Where the browser reads `<theme>.css`, the globals.css of each theme. */
  themesPath: string;
  /** The components a new sandbox starts with. */
  starter: string[];
  /** The components "Add component" offers, by title. */
  components: { name: string; title: string }[];
  /** The themes the Theme select offers, in `kolam theme list` order. */
  themes: { id: string; name: string }[];
  /** npm version ranges for the files a sandbox's package.json lists. */
  versions: Record<string, string>;
}

/** The components the starter App.tsx and the drawn file tree use. */
export const starterComponents = ["button", "dialog", "field", "input"] as const;

/** Production reads the public registry; staging serves its own copy of the staging items. */
export function playgroundRegistry(environment: SiteEnvironment): string {
  return environment === "production" ? "/r" : "/playground/registry";
}

export const playgroundThemesPath = "/playground/themes";

/** The part of a built item the manifest looks at. */
export interface ManifestItem {
  name: string;
  kind: string;
  title: string;
  status: string;
  pro?: boolean | undefined;
  uses?: string[] | undefined;
  packages?: string[] | undefined;
}

/**
 * npm packages a sandbox can't install yet: npm holds only a placeholder under the name, so items
 * that need one are not offered.
 */
export const unpublishedPackages = ["@kolamui/motion"];

/**
 * Free, listed and installable: deprecated items, items for paying customers and items that need an
 * unpublished package are never offered.
 */
function offered(item: ManifestItem): boolean {
  return (
    item.status !== "deprecated" &&
    item.pro !== true &&
    !(item.packages ?? []).some((name) => unpublishedPackages.includes(name))
  );
}

/** Every name an item needs through `uses`, the item itself included; undefined if one is missing. */
export function usesClosure(
  names: readonly string[],
  items: ReadonlyMap<string, ManifestItem>,
): string[] | undefined {
  const seen: string[] = [];
  const visit = (name: string): boolean => {
    if (seen.includes(name)) return true;
    const item = items.get(name);
    if (!item || !offered(item)) return false;
    seen.push(name);
    return (item.uses ?? []).every(visit);
  };
  return names.every(visit) ? seen : undefined;
}

export function buildPlaygroundManifest(options: {
  items: readonly ManifestItem[];
  /** Theme ids the served registry has. */
  servedThemes: readonly string[];
  /** The free built-in themes, in order, with their display names. */
  freeThemes: readonly { id: string; name: string }[];
  environment: SiteEnvironment;
  versions: Record<string, string>;
}): PlaygroundManifest {
  const byName = new Map(options.items.map((item) => [item.name, item]));
  const themes = options.freeThemes
    .filter((theme) => options.servedThemes.includes(theme.id))
    .map(({ id, name }) => ({ id, name }));
  const components = options.items
    .filter((item) => item.kind === "component" && offered(item))
    .filter((item) => usesClosure([item.name], byName) !== undefined)
    .map(({ name, title }) => ({ name, title }))
    .sort((a, b) => a.title.localeCompare(b.title));
  return {
    available: usesClosure(starterComponents, byName) !== undefined && themes.length > 0,
    registry: playgroundRegistry(options.environment),
    themesPath: playgroundThemesPath,
    starter: [...starterComponents],
    components,
    themes,
    versions: options.versions,
  };
}
