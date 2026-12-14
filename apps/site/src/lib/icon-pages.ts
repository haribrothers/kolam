import type { PhaseContext } from "@internal/config/flags";
import {
  type BuiltInIconPackId,
  iconPackInfo,
  missingIcons,
  pascalName,
} from "@kolamui/icons/data";
import { isSectionShown } from "./motion-pages.ts";
import type { SiteEnvironment } from "./release.ts";

export const iconsPageUrl = "/icons";
export const illustrationsPageUrl = "/illustrations";
export const avatarsPageUrl = "/avatars";
export const iconPacksDocsUrl = "/docs/icons";

/**
 * Whether a build serves the icon browser, the illustrations gallery and the avatar generator and
 * links to them: always on staging, and on production once phase 3 ships.
 */
export function showsIconPages(environment: SiteEnvironment, context?: PhaseContext): boolean {
  return isSectionShown("icons", environment, context);
}

/** The packs the icon browser previews, in the order the docs list them. */
export const browserPacks: readonly BuiltInIconPackId[] = [
  "lucide",
  "phosphor",
  "tabler",
  "heroicons",
  "remix",
  "hugeicons",
];

/** The pack's name in the Pack select: the default one says so. */
export const packOptionLabel = (pack: BuiltInIconPackId) =>
  pack === "lucide" ? "Lucide (default)" : iconPackInfo(pack).label;

/** The stroke slider: 1 to 3 in steps of 0.5, 2 by default. */
export const strokeRange = { min: 1, max: 3, step: 0.5, default: 2 } as const;

/** The line under the selected icon: where its drawing comes from. */
export function iconSourceLine(name: string, pack: BuiltInIconPackId): string {
  const label = iconPackInfo(pack).label;
  return (missingIcons[pack] as readonly string[]).includes(name)
    ? `Not in ${label}. Lucide is used.`
    : `From ${label}. Same name in every pack.`;
}

/** What "Copy JSX" copies. */
export const iconJsx = (name: string) => `<Icon name="${name}" />`;

/** The detail panel's code: the project import, the tree-shaken import and the kolam.json line. */
export function iconCode(name: string, pack: BuiltInIconPackId): string {
  return [
    'import { Icon } from "@/components/ui/icon"',
    "",
    iconJsx(name),
    "",
    "// or tree-shaken",
    `import { ${pascalName(name)} } from "@kolamui/icons"`,
    "",
    "// kolam.json",
    `"iconLibrary": "${pack}"`,
  ].join("\n");
}

/** What "Copy SVG" copies: the drawing as a 24 × 24 SVG document in currentColor. */
export function svgDocument(svg: SVGSVGElement): string {
  const copy = svg.cloneNode(true) as SVGSVGElement;
  for (const attribute of [...copy.attributes]) {
    if (/^(?:class|style|focusable|role|aria-|data-)/.test(attribute.name)) {
      copy.removeAttribute(attribute.name);
    }
  }
  for (const element of copy.querySelectorAll("*")) {
    for (const attribute of [...element.attributes]) {
      if (/^(?:class|data-)/.test(attribute.name)) element.removeAttribute(attribute.name);
    }
  }
  copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  copy.setAttribute("width", "24");
  copy.setAttribute("height", "24");
  copy.setAttribute("viewBox", copy.getAttribute("viewBox") ?? "0 0 24 24");
  return copy.outerHTML;
}

/** The six spot illustrations with their card titles. */
export const illustrationCards = [
  { name: "empty-inbox", title: "Empty inbox" },
  { name: "no-results", title: "No results" },
  { name: "success", title: "Success" },
  { name: "not-found", title: "Not found" },
  { name: "offline", title: "Offline" },
  { name: "welcome", title: "Welcome" },
] as const;

export const illustrationSnippet = (name: string) => `<Illustration name="${name}" />`;

/** The themes the illustrations gallery switches between, by registry name. */
export const illustrationThemes = [
  { value: "kolam", label: "Kolam" },
  { value: "turmeric", label: "Turmeric" },
  { value: "peacock", label: "Peacock" },
  { value: "indigo", label: "Neel" },
] as const;

/** The generator's styles: the art styles and the initials. */
export const avatarStyles = [
  { value: "kolam", label: "Kolam pattern" },
  { value: "initials", label: "Initials" },
  { value: "geometric", label: "Geometric" },
] as const;

export const avatarShapes = [
  { value: "circle", label: "Circle" },
  { value: "square", label: "Rounded square" },
] as const;

/** The twelve sample people: fictional first names. */
export const sampleNames = [
  "Ananya",
  "Ravi",
  "Meera",
  "Arjun",
  "Lakshmi",
  "Dev",
  "Priya",
  "Kabir",
  "Nila",
  "Sanjay",
  "Isha",
  "Tara",
] as const;

export const defaultSeed = "Vikram Rao";

/** The generator's code panel. */
export function avatarSnippet(seed: string, style: string, shape: string): string {
  const quoted = seed.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  return [
    "<Avatar",
    `  seed="${quoted}"`,
    `  fallback="${style}"`,
    `  shape="${shape}"`,
    "/>",
    "",
    "// Shown when there is no photo.",
    "// Same seed → same avatar.",
  ].join("\n");
}

/** "Vikram Rao" → "vikram-rao", for the downloaded file's name. */
export function seedSlug(seed: string): string {
  const slug = seed
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "avatar";
}
