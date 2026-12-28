import { type BuiltInIconPackId, iconPackInfo, kebabName } from "@kolamui/icons/data";
import { kolamPackExports } from "./icon-pack-exports";

/** One drawing of a pack outside the Kolam names, as the pack itself exports it. */
export interface PackIcon {
  /** The pack's export: `Rocket`, `IconRocket`, `RiRocketLine`. */
  readonly exportName: string;
  /** The name the browser shows: `rocket`, `rocket-line`. */
  readonly name: string;
}

/** Every drawing of a pack that the Kolam names don't already show, and the drawings by export. */
export interface PackSet {
  readonly pack: BuiltInIconPackId;
  readonly icons: readonly PackIcon[];
  readonly drawings: ReadonlyMap<string, unknown>;
}

type PackModule = Record<string, unknown>;

/**
 * Each pack's whole set, loaded only once the reader picks that pack, so only ever in a browser.
 * Next.js sets NEXT_RUNTIME in the server's build alone, which leaves the packs out of it: together
 * they are a third of its size, and the time the site takes to start on Cloudflare grows with that.
 */
const loaders: Partial<Record<BuiltInIconPackId, () => Promise<PackModule>>> =
  process.env.NEXT_RUNTIME === "nodejs"
    ? {}
    : {
        lucide: () => import("lucide-react") as Promise<PackModule>,
        phosphor: () => import("@phosphor-icons/react") as Promise<PackModule>,
        tabler: () => import("@tabler/icons-react") as Promise<PackModule>,
        heroicons: () => import("@heroicons/react/24/outline") as Promise<PackModule>,
        remix: () => import("@remixicon/react") as Promise<PackModule>,
        hugeicons: () => import("@hugeicons/core-free-icons") as Promise<PackModule>,
      };

/** The pack's drawings by export name, before aliases are folded together. */
function candidates(pack: BuiltInIconPackId, module: PackModule): [string, unknown][] {
  switch (pack) {
    case "lucide":
    case "tabler":
      // Both list their drawings once in `icons`; the module's other exports are aliases.
      return Object.entries((module.icons ?? {}) as PackModule);
    case "remix":
      return Object.entries(module).filter(([key]) => /^Ri[A-Z0-9]/.test(key));
    default:
      // Phosphor, Heroicons and Hugeicons name every drawing `…Icon`.
      return Object.entries(module).filter(([key]) => /^[A-Z][A-Za-z0-9]*Icon$/.test(key));
  }
}

/** `IconRocket` → `rocket`, `RiRocketLine` → `rocket-line`, `RocketLaunchIcon` → `rocket-launch`. */
export function packIconName(pack: BuiltInIconPackId, exportName: string): string {
  const bare =
    pack === "tabler"
      ? exportName.replace(/^Icon/, "")
      : pack === "remix"
        ? exportName.replace(/^Ri/, "")
        : pack === "lucide"
          ? exportName
          : exportName.replace(/Icon$/, "");
  return kebabName(bare);
}

/**
 * A pack's drawings outside the Kolam names: one entry per drawing (an alias of a drawing already
 * listed is left out), without the drawings the Kolam names use, sorted by name.
 */
export function packSetFrom(pack: BuiltInIconPackId, module: PackModule): PackSet {
  const kolam = new Set(kolamPackExports[pack].map((name) => module[name]).filter(Boolean));
  const seen = new Set<unknown>();
  const drawings = new Map<string, unknown>();
  const icons: PackIcon[] = [];
  const sorted = candidates(pack, module).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  for (const [exportName, drawing] of sorted) {
    if (!drawing || seen.has(drawing) || kolam.has(drawing)) continue;
    seen.add(drawing);
    drawings.set(exportName, drawing);
    icons.push({ exportName, name: packIconName(pack, exportName) });
  }
  icons.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  return { pack, icons, drawings };
}

/**
 * How many drawings each pack's set holds beyond the Kolam names, so a loading state can say how
 * big the download is before it arrives. A test keeps these in step with the packs.
 */
export const packSetSizes: Readonly<Record<BuiltInIconPackId, number>> = {
  lucide: 2086,
  phosphor: 1417,
  tabler: 6839,
  heroicons: 237,
  remix: 3043,
  hugeicons: 5964,
};

const loaded = new Map<BuiltInIconPackId, Promise<PackSet>>();

/** Loads a pack's whole set once; later calls get the same set. A failed load can be tried again. */
export function loadPackSet(pack: BuiltInIconPackId): Promise<PackSet> {
  const load = loaders[pack];
  if (!load) return Promise.reject(new Error("Icon packs load only in a browser."));
  let set = loaded.get(pack);
  if (!set) {
    set = load().then((module) => packSetFrom(pack, module));
    set.catch(() => loaded.delete(pack));
    loaded.set(pack, set);
  }
  return set;
}

/** The pack icons whose names hold every word of the query. */
export function searchPackIcons(query: string, icons: readonly PackIcon[]): PackIcon[] {
  const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [...icons];
  return icons.filter((icon) => words.every((word) => icon.name.includes(word)));
}

/** The line under a pack icon that isn't a Kolam name. */
export const packIconSourceLine = (pack: BuiltInIconPackId) =>
  `Only in ${iconPackInfo(pack).label}. It won't change when you switch packs.`;

/** The package each pack's own components come from. */
export const packPackages: Record<BuiltInIconPackId, string> = {
  lucide: "lucide-react",
  phosphor: "@phosphor-icons/react",
  tabler: "@tabler/icons-react",
  heroicons: "@heroicons/react/24/outline",
  remix: "@remixicon/react",
  hugeicons: "@hugeicons/core-free-icons",
};

/** What "Copy JSX" copies for a pack icon, and what the code block shows: the pack's own import. */
export function packIconCode(pack: BuiltInIconPackId, exportName: string): string {
  if (pack === "hugeicons") {
    return [
      'import { HugeiconsIcon } from "@hugeicons/react"',
      `import { ${exportName} } from "${packPackages.hugeicons}"`,
      "",
      `<HugeiconsIcon icon={${exportName}} />`,
    ].join("\n");
  }
  return [`import { ${exportName} } from "${packPackages[pack]}"`, "", `<${exportName} />`].join(
    "\n",
  );
}
