import { repositoryUrl } from "./site-nav.ts";
import { z } from "./zod.ts";

/**
 * The showcase: sites built with Kolam, one approved entry per file in content/showcase. Entries
 * arrive as GitHub issues and are added by maintainers after review, so the site itself collects
 * nothing.
 */

/** The kinds of site, in chip order: the chip's label and the label on a card. */
export const showcaseCategories = [
  { id: "marketing", label: "Marketing", singular: "Marketing" },
  { id: "dashboard", label: "Dashboards", singular: "Dashboard" },
  { id: "ecommerce", label: "eCommerce", singular: "eCommerce" },
  { id: "ai", label: "AI apps", singular: "AI app" },
  { id: "docs", label: "Docs", singular: "Docs" },
] as const;
export type ShowcaseCategory = (typeof showcaseCategories)[number]["id"];

const categoryIds = showcaseCategories.map((category) => category.id) as [
  ShowcaseCategory,
  ...ShowcaseCategory[],
];

/** Every screenshot is this size, so the grid reserves its space before the image loads. */
export const screenshotSize = { width: 1280, height: 800 } as const;

/** A site built with Kolam, as shown on the showcase page. */
export const showcaseEntrySchema = z.object({
  name: z.string().trim().min(1),
  /** Where the card goes. Always https. */
  url: z.string().regex(/^https:\/\/[^\s/]+\.[^\s]+$/, { message: "must be an https address" }),
  category: z.enum(categoryIds),
  /** The theme's display name, such as "Peacock". */
  theme: z.string().trim().min(1),
  /** The screenshot, 1280 × 800 px: a file under public/showcase or an https address. */
  image: z.string().regex(/^(\/showcase\/[\w./-]+|https:\/\/\S+)$/, {
    message: "must be a file under /showcase/ or an https address",
  }),
});
export type ShowcaseEntry = z.infer<typeof showcaseEntrySchema>;

export interface ShowcaseChip {
  id: "all" | ShowcaseCategory;
  label: string;
}

/** "All" and every category. A category with no sites keeps its chip and shows the empty state. */
export const showcaseChips: readonly ShowcaseChip[] = [
  { id: "all", label: "All" },
  ...showcaseCategories.map(({ id, label }) => ({ id, label })),
];

export function filterShowcase(
  entries: readonly ShowcaseEntry[],
  category: ShowcaseChip["id"],
): ShowcaseEntry[] {
  return category === "all" ? [...entries] : entries.filter((entry) => entry.category === category);
}

/** The line under a site's name: "Dashboard · Peacock theme". */
export function showcaseCaption(entry: Pick<ShowcaseEntry, "category" | "theme">): string {
  const category = showcaseCategories.find((item) => item.id === entry.category);
  return `${category?.singular ?? entry.category} · ${entry.theme} theme`;
}

/** What a screen reader hears for a site's link. */
export function showcaseLinkName(name: string): string {
  return `${name} (opens in a new tab)`;
}

/** Entries by name, so the order never depends on file names. */
export function sortShowcase(entries: readonly ShowcaseEntry[]): ShowcaseEntry[] {
  return [...entries].sort((a, b) => a.name.localeCompare(b.name));
}

/** The issue form a site is submitted with: name, URL, category, theme and a screenshot. */
export const showcaseSubmitUrl = `${repositoryUrl}/issues/new?template=showcase.yml`;
