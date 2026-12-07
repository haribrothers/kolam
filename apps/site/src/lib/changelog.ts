import { z } from "./zod.ts";

/**
 * The changelog: one release per file in content/changelog, each with a version, a date, a title
 * and entries tagged by kind and by area. Pure functions over that data, shared by the page, the
 * RSS feed and the tests.
 */

/** The product areas an entry can belong to, in chip order. */
export const changelogAreas = [
  { id: "components", label: "Components" },
  { id: "blocks", label: "Blocks" },
  { id: "cli", label: "CLI" },
  { id: "studio", label: "Studio" },
  { id: "figma", label: "Figma" },
] as const;
export type ChangelogArea = (typeof changelogAreas)[number]["id"];

/** What an entry did, with its label. A breaking entry also needs the release's migration note. */
export const changelogKinds = {
  new: "New",
  improved: "Improved",
  fixed: "Fixed",
  breaking: "Breaking",
} as const;
export type ChangelogKind = keyof typeof changelogKinds;

const areaIds = changelogAreas.map((area) => area.id) as [ChangelogArea, ...ChangelogArea[]];
const kindIds = Object.keys(changelogKinds) as [ChangelogKind, ...ChangelogKind[]];

const semver =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?(?:\+[0-9A-Za-z.-]+)?$/;

const entrySchema = z.object({
  type: z.enum(kindIds),
  area: z.enum(areaIds),
  /** One sentence. `code` and [links](/docs) are the only formatting. */
  text: z.string().trim().min(1),
});

/** The frontmatter of a release file. */
export const releaseSchema = z
  .object({
    version: z.string().regex(semver, "must be a semver version such as 0.2.0"),
    date: z
      .union([z.string(), z.date()])
      .transform((value) => (typeof value === "string" ? value : value.toISOString().slice(0, 10)))
      .refine(
        (value) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)),
        "must be a date as YYYY-MM-DD",
      ),
    title: z.string().trim().min(1),
    entries: z.array(entrySchema).min(1),
    /** What to do about the breaking entries: the text of the callout after "Breaking change". */
    breaking: z.string().trim().min(1).optional(),
  })
  .superRefine((release, context) => {
    const breaks = release.entries.some((entry) => entry.type === "breaking");
    if (breaks && !release.breaking) {
      context.addIssue({
        code: "custom",
        path: ["breaking"],
        message: "a release with a breaking entry needs a `breaking` note saying what to run",
      });
    }
    if (!breaks && release.breaking) {
      context.addIssue({
        code: "custom",
        path: ["breaking"],
        message: "`breaking` is only for a release with a breaking entry",
      });
    }
  });

export type ChangelogEntry = z.infer<typeof entrySchema>;
export type ChangelogRelease = z.infer<typeof releaseSchema>;

function versionParts(version: string): { numbers: number[]; pre: string } {
  const match = semver.exec(version);
  return {
    numbers: [Number(match?.[1] ?? 0), Number(match?.[2] ?? 0), Number(match?.[3] ?? 0)],
    pre: match?.[4] ?? "",
  };
}

/** Semver order: 0.10.0 is after 0.9.0, and 1.0.0 is after 1.0.0-rc.1. */
export function compareVersions(a: string, b: string): number {
  const left = versionParts(a);
  const right = versionParts(b);
  for (let index = 0; index < 3; index++) {
    const difference = (left.numbers[index] ?? 0) - (right.numbers[index] ?? 0);
    if (difference !== 0) return difference;
  }
  if (left.pre === right.pre) return 0;
  if (!left.pre) return 1;
  if (!right.pre) return -1;
  return left.pre.localeCompare(right.pre, "en", { numeric: true });
}

/** Newest first: by date, then by version for releases of the same day. */
export function sortReleases(releases: readonly ChangelogRelease[]): ChangelogRelease[] {
  return [...releases].sort(
    (a, b) => b.date.localeCompare(a.date) || compareVersions(b.version, a.version),
  );
}

/** The id of a release's section on the changelog page, such as `v0.2.0`. */
export function releaseAnchor(version: string): string {
  return `v${version}`;
}

export interface AreaChip {
  id: "all" | ChangelogArea;
  label: string;
}

/** "All" and every area with at least one entry: an area nothing has shipped in gets no chip. */
export function areaChips(releases: readonly ChangelogRelease[]): AreaChip[] {
  const used = new Set(releases.flatMap((release) => release.entries.map((entry) => entry.area)));
  return [{ id: "all", label: "All" }, ...changelogAreas.filter((area) => used.has(area.id))];
}

/** The area a `?area=` value picks: one of the chips, otherwise "all". */
export function areaFromQuery(
  value: string | null | undefined,
  chips: readonly AreaChip[],
): AreaChip["id"] {
  const wanted = value?.trim().toLowerCase();
  return chips.find((chip) => chip.id === wanted)?.id ?? "all";
}

/** The page's query string for an area: none for "all", so the plain URL stays the default. */
export function areaQuery(area: AreaChip["id"]): string {
  return area === "all" ? "" : `?area=${area}`;
}

/**
 * Only the entries of one area; releases left with none are dropped. The migration note stays
 * only while a breaking entry is still shown.
 */
export function filterReleases(
  releases: readonly ChangelogRelease[],
  area: AreaChip["id"],
): ChangelogRelease[] {
  if (area === "all") return [...releases];
  return releases.flatMap((release) => {
    const entries = release.entries.filter((entry) => entry.area === area);
    if (entries.length === 0) return [];
    const { breaking, ...rest } = release;
    const breaks = entries.some((entry) => entry.type === "breaking");
    return [{ ...rest, entries, ...(breaks && breaking ? { breaking } : {}) }];
  });
}

/** Releases shown at first, and added by each "Show older releases". */
export const releasesPerPage = 10;

/**
 * How many releases to show so that a linked release is on the page: enough whole pages to
 * reach it.
 */
export function pageSizeFor(releases: readonly ChangelogRelease[], anchor: string): number {
  const index = releases.findIndex((release) => releaseAnchor(release.version) === anchor);
  if (index < 0) return releasesPerPage;
  return Math.ceil((index + 1) / releasesPerPage) * releasesPerPage;
}

/** A piece of an entry's text. */
export type InlinePart =
  | { type: "text"; text: string }
  | { type: "code"; text: string }
  | { type: "link"; text: string; href: string };

/** Splits an entry's text into plain text, `code` and [links](href). */
export function inlineParts(text: string): InlinePart[] {
  const parts: InlinePart[] = [];
  const pattern = /`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    if (match.index > last) parts.push({ type: "text", text: text.slice(last, match.index) });
    if (match[1] !== undefined) parts.push({ type: "code", text: match[1] });
    else parts.push({ type: "link", text: match[2] ?? "", href: match[3] ?? "" });
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push({ type: "text", text: text.slice(last) });
  return parts;
}

export function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** A path of this site, such as /docs/theming. */
export function isSitePath(href: string): boolean {
  return href.startsWith("/") && !href.startsWith("//");
}

/** Only web addresses and site paths become links; anything else stays as its text. */
export function isLinkable(href: string): boolean {
  return /^https?:\/\//i.test(href) || isSitePath(href);
}

function feedHref(href: string, siteUrl: string): string | undefined {
  if (!isLinkable(href)) return undefined;
  return isSitePath(href) ? `${siteUrl}${href}` : href;
}

function inlineHtml(text: string, siteUrl: string): string {
  return inlineParts(text)
    .map((part) => {
      if (part.type === "code") return `<code>${escapeXml(part.text)}</code>`;
      if (part.type === "link") {
        const href = feedHref(part.href, siteUrl);
        return href
          ? `<a href="${escapeXml(href)}">${escapeXml(part.text)}</a>`
          : escapeXml(part.text);
      }
      return escapeXml(part.text);
    })
    .join("");
}

/** A release's notes as HTML: its title, its entries as a list and the migration note. */
export function releaseHtml(release: ChangelogRelease, siteUrl: string): string {
  const entries = release.entries
    .map(
      (entry) =>
        `<li><strong>${changelogKinds[entry.type]}</strong> ${inlineHtml(entry.text, siteUrl)}</li>`,
    )
    .join("");
  const note = release.breaking
    ? `<p><strong>Breaking change.</strong> ${inlineHtml(release.breaking, siteUrl)}</p>`
    : "";
  return `<p>${escapeXml(release.title)}</p><ul>${entries}</ul>${note}`;
}

/** The feed holds this many releases, newest first. */
export const feedLimit = 50;

export const changelogFeedPath = "/changelog/rss.xml";

/** A date as RSS writes it: "Tue, 01 Dec 2026 00:00:00 GMT". */
function rssDate(date: string): string {
  return new Date(`${date}T00:00:00Z`).toUTCString();
}

/**
 * The changelog as an RSS 2.0 feed: one item per release with its version as the title, its date,
 * a link to its section of the changelog and its entries as HTML. With no releases it is a valid
 * feed with no items.
 */
export function changelogFeed(releases: readonly ChangelogRelease[], siteUrl: string): string {
  const latest = sortReleases(releases).slice(0, feedLimit);
  const page = `${siteUrl}/changelog`;
  const items = latest.map((release) => {
    const link = `${page}#${releaseAnchor(release.version)}`;
    return [
      "    <item>",
      `      <title>${escapeXml(release.version)}</title>`,
      `      <link>${escapeXml(link)}</link>`,
      `      <guid isPermaLink="true">${escapeXml(link)}</guid>`,
      `      <pubDate>${rssDate(release.date)}</pubDate>`,
      `      <description>${escapeXml(releaseHtml(release, siteUrl))}</description>`,
      "    </item>",
    ].join("\n");
  });
  const newest = latest[0];
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    "  <channel>",
    "    <title>Kolam changelog</title>",
    `    <link>${escapeXml(page)}</link>`,
    "    <description>What’s new in Kolam UI, the CLI and Studio.</description>",
    "    <language>en</language>",
    `    <atom:link href="${escapeXml(`${siteUrl}${changelogFeedPath}`)}" rel="self" type="application/rss+xml" />`,
    ...(newest ? [`    <lastBuildDate>${rssDate(newest.date)}</lastBuildDate>`] : []),
    ...items,
    "  </channel>",
    "</rss>",
    "",
  ].join("\n");
}
