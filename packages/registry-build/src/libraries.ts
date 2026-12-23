/**
 * The third-party libraries Kolam's items are built on: every npm package an item installs except
 * `tailwind-variants`, the primitives (Base UI, Radix) and Kolam's own `@kolamui/*` packages,
 * which the Installation docs page names once. Each library has its display name, its site and its
 * licence (as its own package.json states it); its major version comes from the UI package's
 * dependencies at build time. A package an item installs that is in neither this table nor the
 * excluded set fails the build, so a new library can't ship unnamed.
 */

export interface Library {
  /** The name readers know it by, such as "TanStack Table". */
  name: string;
  /** Its own site. */
  url: string;
  /** Its licence, as its package.json states it. */
  licence: string;
  /**
   * The npm packages that make it up, the main one first. When the packages an item installs share
   * one major version, that is the library's; when they don't, each shows its own.
   */
  packages: readonly string[];
}

/** A library as a docs page names it: with its major version and the packages an item installs. */
export interface BuiltOnLibrary {
  name: string;
  url: string;
  licence: string;
  /**
   * The major version, such as "8". When the installed packages' majors differ, each package's
   * short name with its own, such as "core 6 / sortable 10".
   */
  version: string;
  /** The library's packages that the item installs, in the library's order. */
  packages: string[];
}

export const libraries: readonly Library[] = [
  {
    name: "TanStack Table",
    url: "https://tanstack.com/table",
    licence: "MIT",
    packages: ["@tanstack/react-table"],
  },
  {
    name: "TanStack Virtual",
    url: "https://tanstack.com/virtual",
    licence: "MIT",
    packages: ["@tanstack/react-virtual"],
  },
  {
    name: "Recharts",
    url: "https://github.com/recharts/recharts",
    licence: "MIT",
    packages: ["recharts"],
  },
  { name: "Shiki", url: "https://shiki.style", licence: "MIT", packages: ["shiki"] },
  {
    name: "react-markdown",
    url: "https://github.com/remarkjs/react-markdown",
    licence: "MIT",
    packages: ["react-markdown"],
  },
  {
    name: "remark-gfm",
    url: "https://github.com/remarkjs/remark-gfm",
    licence: "MIT",
    packages: ["remark-gfm"],
  },
  {
    name: "libphonenumber-js",
    url: "https://gitlab.com/catamphetamine/libphonenumber-js",
    licence: "MIT",
    packages: ["libphonenumber-js"],
  },
  {
    name: "dnd-kit",
    url: "https://dndkit.com",
    licence: "MIT",
    packages: ["@dnd-kit/core", "@dnd-kit/sortable"],
  },
  {
    name: "temporal-polyfill",
    url: "https://github.com/fullcalendar/temporal-polyfill",
    licence: "MIT",
    packages: ["temporal-polyfill"],
  },
  {
    name: "three.js",
    url: "https://threejs.org",
    licence: "MIT",
    // Its types come in a package of their own.
    packages: ["three", "@types/three"],
  },
];

/**
 * Whether a package is one the docs don't name per item: `tailwind-variants`, the primitives
 * (`@base-ui/*`, `radix-ui`, `@radix-ui/*`) and Kolam's own `@kolamui/*` packages.
 */
export function isExcludedPackage(name: string): boolean {
  return (
    name === "tailwind-variants" ||
    name === "radix-ui" ||
    name.startsWith("@base-ui/") ||
    name.startsWith("@radix-ui/") ||
    name.startsWith("@kolamui/")
  );
}

/** The library a package belongs to, if the table has it. */
export function libraryOf(packageName: string): Library | undefined {
  return libraries.find((library) => library.packages.includes(packageName));
}

/** The packages an item installs that are neither excluded nor in the library table. */
export function unknownPackages(packages: readonly string[]): string[] {
  return packages.filter((name) => !isExcludedPackage(name) && !libraryOf(name));
}

/** The major version of each package, such as `{ recharts: "3" }`. */
export type PackageMajors = Readonly<Record<string, string>>;

/**
 * The libraries behind a set of installed packages, once each, in the table's order. A package
 * that is neither excluded nor in the table fails, named, so a new library can't ship unnamed.
 */
export function librariesFor(
  packages: Iterable<string>,
  majors: PackageMajors,
  item = "An item",
): BuiltOnLibrary[] {
  const installed = new Set(packages);
  const unknown = unknownPackages([...installed]);
  if (unknown.length > 0) {
    throw new Error(
      `${item} installs ${unknown.join(", ")}, which the library table doesn't name. Add it to the table in packages/registry-build/src/libraries.ts, or to the excluded packages.`,
    );
  }
  return libraries.flatMap((library) => {
    const used = library.packages.filter((name) => installed.has(name));
    const main = used[0];
    if (!main) return [];
    const versions = used.map((name) => {
      const version = majors[name];
      if (!version) throw new Error(`The version of ${name} (${library.name}) is unknown.`);
      return version;
    });
    const version = versions.every((major) => major === versions[0])
      ? (versions[0] as string)
      : used.map((name, index) => `${shortName(name)} ${versions[index]}`).join(" / ");
    return [
      { name: library.name, url: library.url, licence: library.licence, version, packages: used },
    ];
  });
}

/** A package's name without its scope: "sortable" for `@dnd-kit/sortable`. */
function shortName(packageName: string): string {
  return packageName.split("/").at(-1) ?? packageName;
}

/** The command a docs page shows above the Built on line, which installs the packages too. */
export const addCommand = "npx kolamui add";

/** A package without its version. Written out here, since pages load this file in the browser. */
const packageName = (spec: string) => spec.replace(/(?<=.)@.*$/, "");

/** An item as the closure over `uses` reads it: its own packages and the items it uses. */
export interface ItemPackages {
  packages?: readonly string[];
  primitivePackages?: Partial<Record<string, readonly string[]>>;
  uses?: readonly string[];
}

/**
 * Every package an item installs with every item it uses, at any depth: what
 * `npx kolamui add` installs for it. Uses the registry doesn't list are skipped.
 */
export function packagesThroughUses(
  name: string,
  items: ReadonlyMap<string, ItemPackages>,
): string[] {
  const seen = new Set<string>();
  const packages = new Set<string>();
  const visit = (current: string) => {
    if (seen.has(current)) return;
    seen.add(current);
    const item = items.get(current);
    if (!item) return;
    for (const pkg of item.packages ?? []) packages.add(packageName(pkg));
    for (const list of Object.values(item.primitivePackages ?? {})) {
      for (const pkg of list ?? []) packages.add(packageName(pkg));
    }
    for (const used of item.uses ?? []) visit(used);
  };
  visit(name);
  return [...packages].sort();
}

/** "A", "A and B", "A, B and C". */
export function joinWords(words: readonly string[]): string {
  if (words.length <= 1) return words.join("");
  return `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`;
}

export interface BuiltOnFormat {
  /** How a library's name shows, such as a Markdown link. */
  name?: (library: BuiltOnLibrary) => string;
  /** How a package name shows, such as in backticks. */
  code?: (text: string) => string;
}

/**
 * "Built on TanStack Table 8 (MIT) and TanStack Virtual 3 (MIT). npx kolamui add installs them
 * too: @tanstack/react-table, @tanstack/react-virtual." Empty when there are no libraries.
 */
export function builtOnLine(list: readonly BuiltOnLibrary[], format: BuiltOnFormat = {}): string {
  if (list.length === 0) return "";
  const name = format.name ?? ((library: BuiltOnLibrary) => library.name);
  const code = format.code ?? ((text: string) => text);
  const packages = list.flatMap((library) => library.packages);
  const named = joinWords(
    list.map((library) => `${name(library)} ${library.version} (${library.licence})`),
  );
  const them = packages.length === 1 ? "it" : "them";
  return `Built on ${named}. ${code(addCommand)} installs ${them} too: ${packages.map(code).join(", ")}.`;
}

/** The same line in Markdown: each name a link to its site, each package in backticks. */
export function builtOnMarkdown(list: readonly BuiltOnLibrary[]): string {
  return builtOnLine(list, {
    name: (library) => `[${library.name}](${library.url})`,
    code: (text) => `\`${text}\``,
  });
}
