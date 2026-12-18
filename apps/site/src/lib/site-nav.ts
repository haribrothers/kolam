import {
  isPhaseFlagOn,
  type PhaseContext,
  type PhaseFlag,
  phaseFlags,
} from "@internal/config/flags";
import type { KolamIconName } from "@kolamui/icons";
import { isSectionShown } from "./motion-pages.ts";
import type { SiteEnvironment } from "./release.ts";

export const repositoryUrl = "https://github.com/haribrothers/kolam";
export const licenceFileUrl = `${repositoryUrl}/blob/main/LICENSE`;
/** Where the Studio links go until Studio routing exists: the Studio page of the site. */
export const studioPath = "/studio";

export interface NavLink {
  readonly label: string;
  readonly href: string;
  /** The phase flag that hides the link until its phase ships. */
  readonly flag?: PhaseFlag;
  /** Opens another site. */
  readonly external?: boolean;
  /** Other paths that belong to the link's section and mark it as current. */
  readonly sections?: readonly string[];
}

const visible = (links: readonly NavLink[], context?: PhaseContext): NavLink[] =>
  links.filter((link) => !link.flag || isPhaseFlagOn(link.flag, context));

/** A page in a header menu: its link, a one-line description and the icon drawn beside it. */
export interface NavPage extends NavLink {
  readonly description: string;
  /** A Kolam icon name. */
  readonly icon: KolamIconName;
}

/** A header menu: pages that share something, named for what they share (never after one of them). */
export interface NavGroup {
  readonly label: string;
  readonly pages: readonly NavPage[];
}

type HeaderEntry = NavLink | NavGroup;

const isGroup = (entry: HeaderEntry): entry is NavGroup => "pages" in entry;

/** The header, in order: two links, five menus, then Studio and Pricing. */
const headerEntries: readonly HeaderEntry[] = [
  { label: "Docs", href: "/docs" },
  { label: "Components", href: "/docs/components" },
  {
    label: "Data",
    pages: [
      {
        label: "Tables",
        href: "/data/tables",
        flag: "data",
        icon: "rows",
        description: "Live data table examples: sort, filter, pin, group and edit.",
      },
      {
        label: "Charts",
        href: "/data/charts",
        flag: "data",
        icon: "chart-bar",
        description: "Area, bar, line, donut, radar and radial charts by type.",
      },
    ],
  },
  {
    label: "Animation",
    pages: [
      {
        label: "Motion",
        href: "/motion",
        flag: "motion",
        icon: "play",
        description: "Presets for enter, exit and attention on the motion tokens.",
      },
      {
        label: "Effects",
        href: "/effects",
        flag: "motion",
        icon: "sparkles",
        description: "Text, card and carousel effects to place on a page.",
      },
      {
        label: "Backgrounds",
        href: "/backgrounds",
        flag: "motion",
        icon: "circle-dashed",
        description: "Moving backgrounds that keep your text readable.",
      },
      {
        label: "Interactions",
        href: "/interactions",
        flag: "motion",
        icon: "zap",
        description: "How your own components press, load and confirm.",
      },
    ],
  },
  {
    label: "Styling",
    pages: [
      {
        label: "Themes",
        href: "/themes",
        icon: "palette",
        description: "Ready-made colour themes for light and dark.",
      },
      {
        label: "Looks",
        href: "/looks",
        flag: "motion",
        icon: "sliders",
        description: "Borders, depth and surfaces in five looks.",
      },
      {
        label: "Type",
        href: "/type",
        flag: "motion",
        icon: "pencil",
        description: "Heading, body and code fonts from 40 open fonts.",
      },
    ],
  },
  {
    label: "Graphics",
    pages: [
      {
        label: "Icons",
        href: "/icons",
        flag: "icons",
        icon: "star",
        description: "One set of names in any icon pack.",
      },
      {
        label: "Illustrations",
        href: "/illustrations",
        flag: "icons",
        icon: "image",
        description: "Spot pictures for empty, error and success states.",
      },
      {
        label: "Avatars",
        href: "/avatars",
        flag: "icons",
        icon: "user",
        description: "Generated avatars for people without photos.",
      },
    ],
  },
  {
    label: "Patterns",
    pages: [
      {
        label: "Blocks",
        href: "/blocks",
        flag: "blocks",
        icon: "grid",
        description: "Ready-made sections to drop into a page.",
      },
      {
        label: "Templates",
        href: "/templates",
        flag: "templates",
        icon: "folder",
        description: "Full apps to start from.",
      },
    ],
  },
  { label: "Studio", href: studioPath, flag: "studio" },
  { label: "Pricing", href: "/pricing", flag: "pricing" },
];

/** Every page the header reaches, menus opened up, in header order. */
const headerPages = (): NavLink[] =>
  headerEntries.flatMap<NavLink>((entry) => (isGroup(entry) ? entry.pages : [entry]));

/**
 * The sections that open only once their phase ships and that a build for `environment` doesn't
 * show yet, each with why. Staging shows the motion, effects, looks, type, icon and data pages before
 * their phase ships.
 */
export function heldBackSections(
  context?: PhaseContext,
  environment: SiteEnvironment = "production",
): Map<string, string> {
  const held = new Map<string, string>();
  const links: readonly NavLink[] = [
    ...headerPages(),
    { label: "Old motion playground", href: "/motion/playground", flag: "motion" },
    { label: "Marketplace", href: "/marketplace", flag: "marketplace" },
  ];
  for (const link of links) {
    if (link.flag && !isSectionShown(link.flag, environment, context)) {
      held.set(link.href, `ships in phase ${phaseFlags[link.flag].phase}`);
    }
  }
  return held;
}

/** A header item: a plain link, or a menu of two or more pages. */
export type HeaderItem =
  | ({ readonly kind: "link" } & NavLink)
  | { readonly kind: "menu"; readonly label: string; readonly pages: readonly NavPage[] };

const shown = (link: NavLink, context?: PhaseContext, environment?: SiteEnvironment) =>
  !link.flag || isSectionShown(link.flag, environment ?? "production", context);

/**
 * The header's items, in order, without the pages a build for `environment` doesn't show yet:
 * those whose phase hasn't shipped, except Motion, Effects, Looks, Type, the icon pages, Tables and
 * Charts, which staging shows first. A menu with no page shown is left out, and a menu with one page shown is a
 * plain link named after that page.
 */
export function headerNav(
  context?: PhaseContext,
  environment: SiteEnvironment = "production",
): HeaderItem[] {
  const items: HeaderItem[] = [];
  for (const entry of headerEntries) {
    if (!isGroup(entry)) {
      if (shown(entry, context, environment)) items.push({ kind: "link", ...entry });
      continue;
    }
    const pages = entry.pages.filter((page) => shown(page, context, environment));
    const [only] = pages;
    if (pages.length === 1 && only) {
      const { description: _, icon: __, ...link } = only;
      items.push({ kind: "link", ...link });
    } else if (pages.length > 1) items.push({ kind: "menu", label: entry.label, pages });
  }
  return items;
}

/** Header links with an icon of their own, for search results; menu pages carry theirs. */
const linkIcons: Readonly<Record<string, KolamIconName>> = {
  [studioPath]: "wrench",
  "/pricing": "tag",
};

/**
 * The pages the header reaches in a build for `environment`, menus opened up, each with its
 * icon and the menu it sits in. Docs and Components are left out: search lists them as results of
 * their own kinds.
 */
export function searchablePages(
  context?: PhaseContext,
  environment: SiteEnvironment = "production",
): { label: string; href: string; icon: KolamIconName; menu?: string; description?: string }[] {
  return headerEntries.flatMap((entry) => {
    if (!isGroup(entry)) {
      const icon = linkIcons[entry.href];
      return icon && shown(entry, context, environment)
        ? [{ label: entry.label, href: entry.href, icon }]
        : [];
    }
    return entry.pages
      .filter((page) => shown(page, context, environment))
      .map((page) => ({
        label: page.label,
        href: page.href,
        icon: page.icon,
        menu: entry.label,
        description: page.description,
      }));
  });
}

/** The links of the header items, menus opened up, in header order. */
export function headerLinks(items: readonly HeaderItem[]): NavLink[] {
  return items.flatMap<NavLink>((item) => (item.kind === "menu" ? item.pages : [item]));
}

export function showsOpenStudio(context?: PhaseContext): boolean {
  return isPhaseFlagOn("studio", context);
}

/** The Preview chip shows while the release train is below 1.0. */
export function showsPreviewChip(context?: PhaseContext): boolean {
  return !isPhaseFlagOn("stableRelease", context);
}

/**
 * The header page a path belongs to: the link whose path is the longest prefix of it. So
 * `/docs/components` marks Components, `/docs/installation` marks Docs, `/motion/fade-up`
 * marks Motion and `/backgrounds/pulli-field` marks Backgrounds. A link's other sections count as its own.
 */
export function currentSection(
  pathname: string,
  items: readonly (NavLink | HeaderItem)[],
): string | undefined {
  const links = items.flatMap<NavLink>((item) =>
    "kind" in item && item.kind === "menu" ? item.pages : [item as NavLink],
  );
  let best: { href: string; length: number } | undefined;
  for (const link of links) {
    if (link.external) continue;
    for (const path of [link.href, ...(link.sections ?? [])]) {
      const matches = pathname === path || pathname.startsWith(`${path}/`);
      if (matches && (!best || path.length > best.length)) {
        best = { href: link.href, length: path.length };
      }
    }
  }
  return best?.href;
}

/** The header menu that holds the current page, by its label, such as Graphics on `/icons`. */
export function currentGroup(pathname: string, items: readonly HeaderItem[]): string | undefined {
  const href = currentSection(pathname, items);
  if (!href) return undefined;
  return items.find((item) => item.kind === "menu" && item.pages.some((page) => page.href === href))
    ?.label;
}

/**
 * The section tabs of a page in a header menu: the menu's label and the pages it shows, or
 * undefined for a page in no menu, or in a menu that shows only it.
 */
export function sectionTabs(
  href: string,
  context?: PhaseContext,
  environment: SiteEnvironment = "production",
): { label: string; pages: NavPage[] } | undefined {
  const group = headerEntries.find(
    (entry): entry is NavGroup => isGroup(entry) && entry.pages.some((page) => page.href === href),
  );
  if (!group) return undefined;
  const pages = group.pages.filter((page) => shown(page, context, environment));
  return pages.length > 1 ? { label: group.label, pages } : undefined;
}

export interface FooterColumn {
  readonly title: string;
  readonly links: NavLink[];
}

/** The showcase link appears once this many entries are approved. */
export const showcaseMinimum = 6;

export function footerColumns(context?: PhaseContext, approvedShowcaseEntries = 0): FooterColumn[] {
  const community: NavLink[] = [
    { label: "GitHub", href: repositoryUrl, external: true },
    ...(approvedShowcaseEntries >= showcaseMinimum
      ? [{ label: "Showcase", href: "/showcase" }]
      : []),
    { label: "Marketplace", href: "/marketplace", flag: "marketplace" },
  ];
  return [
    {
      title: "Product",
      links: visible(
        [
          { label: "Components", href: "/docs/components" },
          { label: "Blocks", href: "/blocks", flag: "blocks" },
          { label: "Studio", href: studioPath, flag: "studio" },
          { label: "Pricing", href: "/pricing", flag: "pricing" },
        ],
        context,
      ),
    },
    {
      title: "Resources",
      links: [
        { label: "Docs", href: "/docs" },
        { label: "Changelog", href: "/changelog" },
        { label: "Roadmap", href: "/roadmap" },
        { label: "llms.txt", href: "/llms.txt" },
      ],
    },
    { title: "Community", links: visible(community, context) },
  ];
}

/** The single row of links in the phone footer. */
export function phoneFooterLinks(context?: PhaseContext): NavLink[] {
  return visible(
    [
      { label: "Docs", href: "/docs" },
      { label: "Pricing", href: "/pricing", flag: "pricing" },
      { label: "GitHub", href: repositoryUrl, external: true },
      { label: "Changelog", href: "/changelog" },
    ],
    context,
  );
}

export const legalLinks: readonly NavLink[] = [
  { label: "Terms", href: "/legal/terms" },
  { label: "Privacy", href: "/legal/privacy" },
  { label: "Licence", href: "/legal/licence" },
];

/** The 404 page's "Popular" links. */
export function popularLinks(context?: PhaseContext): NavLink[] {
  return visible(
    [
      { label: "Installation", href: "/docs/installation" },
      { label: "Components", href: "/docs/components" },
      { label: "Blocks", href: "/blocks", flag: "blocks" },
    ],
    context,
  );
}

/** The 404 page's search query: the last path segment, dashes turned into spaces. */
export function searchQueryFromPath(pathname: string): string {
  const segment = pathname.split("/").filter(Boolean).at(-1) ?? "";
  let decoded = segment;
  try {
    decoded = decodeURIComponent(segment);
  } catch {
    // A malformed escape stays as it was typed.
  }
  return decoded.replace(/-+/g, " ").trim();
}
