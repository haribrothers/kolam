import {
  isPhaseFlagOn,
  type PhaseContext,
  type PhaseFlag,
  phaseFlags,
} from "@internal/config/flags";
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

const headerLinks: readonly NavLink[] = [
  { label: "Docs", href: "/docs" },
  { label: "Components", href: "/docs/components" },
  { label: "Icons", href: "/icons", flag: "icons", sections: ["/illustrations", "/avatars"] },
  { label: "Motion", href: "/motion", flag: "motion" },
  { label: "Effects", href: "/effects", flag: "motion" },
  { label: "Blocks", href: "/blocks", flag: "blocks" },
  { label: "Templates", href: "/templates", flag: "templates" },
  { label: "Themes", href: "/themes" },
  { label: "Looks", href: "/looks", flag: "motion" },
  { label: "Studio", href: studioPath, flag: "studio" },
  { label: "Pricing", href: "/pricing", flag: "pricing" },
];

/**
 * The sections that open only once their phase ships and that a build for `environment` doesn't
 * show yet, each with why. Staging shows the motion, effects and looks pages before their phase
 * ships.
 */
export function heldBackSections(
  context?: PhaseContext,
  environment: SiteEnvironment = "production",
): Map<string, string> {
  const held = new Map<string, string>();
  const links: readonly NavLink[] = [
    ...headerLinks,
    { label: "Old motion playground", href: "/motion/playground", flag: "motion" },
    { label: "Illustrations", href: "/illustrations", flag: "icons" },
    { label: "Avatars", href: "/avatars", flag: "icons" },
    { label: "Marketplace", href: "/marketplace", flag: "marketplace" },
  ];
  for (const link of links) {
    if (link.flag && !isSectionShown(link.flag, environment, context)) {
      held.set(link.href, `ships in phase ${phaseFlags[link.flag].phase}`);
    }
  }
  return held;
}

/**
 * The header's sections, in order, without the ones a build for `environment` doesn't show yet:
 * those whose phase hasn't shipped, except Motion, Effects, Looks and Icons, which staging shows
 * first.
 */
export function headerNav(
  context?: PhaseContext,
  environment: SiteEnvironment = "production",
): NavLink[] {
  return headerLinks.filter(
    (link) => !link.flag || isSectionShown(link.flag, environment, context),
  );
}

export function showsOpenStudio(context?: PhaseContext): boolean {
  return isPhaseFlagOn("studio", context);
}

/** The Preview chip shows while the release train is below 1.0. */
export function showsPreviewChip(context?: PhaseContext): boolean {
  return !isPhaseFlagOn("stableRelease", context);
}

/**
 * The header section a path belongs to: the link whose path is the longest prefix of it. So
 * `/docs/components` marks Components, `/docs/installation` marks Docs, `/motion/fade-up`
 * marks Motion and `/effects/marquee` marks Effects. A link's other sections count as its own, so
 * `/illustrations` marks Icons.
 */
export function currentSection(pathname: string, links: readonly NavLink[]): string | undefined {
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
