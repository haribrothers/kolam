import { type BuiltOnLibrary, addCommand as kolamAdd } from "@internal/registry-build/libraries";

/**
 * The data galleries (Tables, Charts): pages of example cards, one registry block each, in groups
 * with a chip per group, a filter field and a rail. A gallery names its examples in order with
 * their groups; the registry gives each its title, description, props, uses and code.
 */

/** One file of an example as `kolam add` installs it. */
export interface GalleryFile {
  path: string;
  code: string;
  /** The address of a file that is a picture, which has no code to read. */
  picture?: string;
}

/** A block's files: one set for both primitives, or a set of its own for Radix as well. */
export interface BlockCode {
  files: GalleryFile[];
  radix?: GalleryFile[];
}

/** What the page of a gallery block says it uses, as the site build records it. */
export interface BlockFacts {
  /** The registry items it installs with it. */
  uses: string[];
  /** The npm packages it names itself. */
  packages: string[];
  primitives: ("base-ui" | "radix")[];
  /** The names of related blocks, each of which has a page on staging. */
  related: string[];
}

/** A gallery example's registry block, as the site build records it in `.generated/gallery.json`. */
export interface GalleryBlock {
  name: string;
  title: string;
  summary: string;
  uses: string[];
  packages: string[];
  /** The third-party libraries it installs, with every item it uses counted. */
  libraries: BuiltOnLibrary[];
  /** The props or APIs it shows, as mono chips. */
  features: string[];
  /** Its files, its own file first. */
  files: GalleryFile[];
}

/**
 * An example on a gallery page. Its files are named only: their code loads when the card's code is
 * first opened or copied, so the page doesn't carry it.
 */
export interface GalleryExample extends Omit<GalleryBlock, "files"> {
  /** Its files' paths, its own file first. */
  files: string[];
  /** The short name in the rail and the Jump to select. */
  label: string;
  /** Built in the latest round; marked "New". */
  isNew: boolean;
}

export interface GalleryGroup {
  id: string;
  title: string;
  description: string;
  examples: GalleryExample[];
}

/** How a gallery lists its examples: groups in order, each with its examples in order. */
export interface GalleryPlan {
  groups: readonly {
    id: string;
    title: string;
    description: string;
    examples: readonly { name: string; label: string; isNew?: boolean }[];
  }[];
}

/**
 * The gallery's groups with each example's registry block. An example the registry doesn't have
 * is an error, so a renamed block can't drop off the page unnoticed.
 */
export function galleryGroups(plan: GalleryPlan, blocks: readonly GalleryBlock[]): GalleryGroup[] {
  return plan.groups.map((group) => ({
    id: group.id,
    title: group.title,
    description: group.description,
    examples: group.examples.map((example) => {
      const block = blocks.find((entry) => entry.name === example.name);
      if (!block) throw new Error(`The registry has no block named ${example.name}.`);
      return {
        ...block,
        files: block.files.map((file) => file.path),
        label: example.label,
        isNew: example.isNew ?? false,
      };
    }),
  }));
}

/** The chip ids every gallery has besides its groups. */
export type GalleryChipId = "all" | "new" | (string & {});

export interface GalleryChip {
  id: GalleryChipId;
  label: string;
  count: number;
}

/** "All 16", "New 5" (when any are new), then one chip per group with its count. */
export function galleryChips(groups: readonly GalleryGroup[]): GalleryChip[] {
  const all = groups.flatMap((group) => group.examples);
  const fresh = all.filter((example) => example.isNew).length;
  return [
    { id: "all", label: "All", count: all.length },
    ...(fresh > 0 ? [{ id: "new", label: "New", count: fresh }] : []),
    ...groups.map((group) => ({ id: group.id, label: group.title, count: group.examples.length })),
  ];
}

/** Whether an example's title or description holds every word of the filter, ignoring case. */
export function matchesFilter(
  example: Pick<GalleryExample, "title" | "summary" | "label">,
  text: string,
) {
  const words = text.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const haystack = `${example.title} ${example.label} ${example.summary}`.toLowerCase();
  return words.every((word) => haystack.includes(word));
}

/** The groups and examples a chip and the filter text leave, without the groups left empty. */
export function shownGroups(
  groups: readonly GalleryGroup[],
  chip: GalleryChipId,
  text: string,
): GalleryGroup[] {
  return groups
    .filter((group) => chip === "all" || chip === "new" || group.id === chip)
    .map((group) => ({
      ...group,
      examples: group.examples.filter(
        (example) => (chip !== "new" || example.isNew) && matchesFilter(example, text),
      ),
    }))
    .filter((group) => group.examples.length > 0);
}

/** The command that installs an example: `npx kolamui add <name>`. */
export const addCommand = (name: string) => `${kolamAdd} ${name}`;

/**
 * "Uses data-table, avatar, button · adds @tanstack/react-table, @tanstack/react-virtual": the
 * items it uses, then the npm packages of the libraries its "Built on" note names, so the two
 * agree.
 */
export function usesLine(example: Pick<GalleryBlock, "uses" | "libraries">): string {
  const packages = example.libraries.flatMap((library) => library.packages);
  const uses = example.uses.length > 0 ? `Uses ${example.uses.join(", ")}` : "";
  const adds = packages.length > 0 ? `adds ${packages.join(", ")}` : "";
  return [uses, adds].filter(Boolean).join(" · ");
}

/** Where a block's files are served, as `BlockCode`. */
export const galleryCodePath = (name: string) => `/gallery-code/${name}.json`;

/** The code fence language of a file, for syntax colours. */
export function fileLanguage(path: string): string {
  if (path.endsWith(".tsx")) return "tsx";
  if (path.endsWith(".ts")) return "ts";
  if (path.endsWith(".css")) return "css";
  return "text";
}
