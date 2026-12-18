import coverage from "@internal/ui/shadcn-coverage.json";
import { markdownComponents } from "@/components/docs/markdown-components";
import { phaseContext, siteEnvironment, siteUrl } from "./build.ts";
import { componentPage } from "./components/catalog.ts";
import {
  type CoverageEntry,
  coverageLead,
  coverageRows,
  coverageUrl,
  onlyInKolam,
} from "./components/coverage.ts";
import { registryItemDocs } from "./generated-data.ts";
import { llmsFull, llmsIndex, markdownUrl, pageMarkdown } from "./llms.ts";
import { type LibraryPageId, libraryPageOf } from "./motion-library.ts";
import { showsMotionPages } from "./motion-pages.ts";
import {
  exitUsageJsx,
  type PresetPageData,
  presetCss,
  presetHref,
  presetJsx,
} from "./preset-page.ts";
import { builtPresetPages } from "./preset-pages.ts";
import {
  componentItems,
  componentUrl,
  effectItems,
  isEffect,
  itemPageUrl,
  type RegistryItem,
} from "./registry-items.ts";
import { docsPagesInOrder, registryItems } from "./site-content.ts";
import type { DocsPage } from "./source.ts";

/** The Markdown of a docs page written in MDX, its components in their Markdown form. */
export async function docsPageMarkdown(page: DocsPage): Promise<string> {
  const body = await page.data.getText("processed", { components: markdownComponents });
  return pageMarkdown({
    title: page.data.title,
    description: page.data.description,
    body,
    siteUrl,
  });
}

/**
 * The Markdown of a component page: the item docs the registry build writes next to the item, or,
 * until it does, the summary and install command from the item's metadata.
 */
export async function componentMarkdown(item: RegistryItem): Promise<string> {
  const docs = registryItemDocs(item.name);
  if (docs) return `${docs.trim()}\n`;
  return pageMarkdown({
    title: item.title,
    description: item.summary,
    body: [
      "## Installation",
      "",
      "```bash",
      `npx kolamui add ${item.name}`,
      "```",
      "",
      `Full page: [${item.title}](${itemPageUrl(item)})`,
    ].join("\n"),
    siteUrl,
  });
}

/** The Markdown of the component index: every component with its summary. */
export function componentsIndexMarkdown(items: readonly RegistryItem[]): string {
  return pageMarkdown({
    title: "Components",
    description: "Every Kolam component. Add any of them with npx kolamui add <name>.",
    body: items
      .map(
        (item) =>
          `- [${item.title}](${markdownUrl(componentUrl(item.name))})${item.summary ? `: ${item.summary}` : ""}`,
      )
      .join("\n"),
    siteUrl,
  });
}

/** The Markdown of the shadcn/ui coverage page: the same rows and extras the page shows. */
export async function coverageMarkdown(): Promise<string> {
  const entries = coverage as CoverageEntry[];
  const pages = (await registryItems())
    .filter((item) => item.kind === "component" && !isEffect(item))
    .map((item) => ({
      name: item.name,
      title: item.title,
      category: typeof item.meta?.category === "string" ? item.meta.category : undefined,
    }))
    .sort((a, b) => a.title.localeCompare(b.title));
  const rows = coverageRows(entries, pages, siteEnvironment);
  const kolam = (row: (typeof rows)[number]) =>
    row.title
      ? `[${row.title}](${markdownUrl(componentUrl(row.kolam))})${row.renamed ? ` (\`${row.kolam}\`)` : ""}`
      : `\`${row.kolam}\`${row.plannedPhase ? ` (phase ${row.plannedPhase})` : ""}`;
  const extras = onlyInKolam(entries, pages);
  return pageMarkdown({
    title: "shadcn/ui coverage",
    description: coverageLead(rows, entries.length),
    body: [
      "## Component by component",
      "",
      "| shadcn/ui | Kolam |",
      "| --- | --- |",
      ...rows.map((row) => `| ${row.shadcn} | ${kolam(row)} |`),
      ...(extras.length > 0
        ? [
            "",
            "## Only in Kolam",
            "",
            ...extras.map((page) => `- [${page.title}](${markdownUrl(componentUrl(page.name))})`),
          ]
        : []),
    ].join("\n"),
    siteUrl,
  });
}

/** The coverage page as llms.txt lists it. */
export const coveragePage = { title: "shadcn/ui coverage", url: coverageUrl };

/**
 * The components with a generated page: those without a content page of their own at
 * `/docs/components/<name>`. Effects are left out: they have pages of
 * their own.
 */
export async function componentPageItems(): Promise<RegistryItem[]> {
  const contentUrls = new Set(docsPagesInOrder().map((page) => page.url));
  return componentItems(await registryItems()).filter(
    (item) => !isEffect(item) && !contentUrls.has(componentUrl(item.name)),
  );
}

/**
 * The motion-library items with a page of their own, or those of one library page: none where
 * this build leaves those pages out.
 */
export async function effectPageItems(page?: LibraryPageId): Promise<RegistryItem[]> {
  if (!showsMotionPages(siteEnvironment, phaseContext)) return [];
  const items = await registryItems();
  return [...componentItems(items).filter(isEffect), ...effectItems(items)]
    .filter((item) => !page || libraryPageOf(String(item.meta?.family)).id === page)
    .sort((a, b) => a.title.localeCompare(b.title));
}

/** A library page's Markdown copy of one item (`/backgrounds/<name>.md`), or undefined. */
export async function libraryItemMarkdown(
  page: LibraryPageId,
  name: string,
): Promise<string | undefined> {
  const item = (await effectPageItems(page)).find((entry) => entry.name === name);
  return item && componentMarkdown(item);
}

/** A table cell's text, with no pipe to end the cell early. */
const cell = (text: string) => text.replace(/\|/g, "\\|");

/** The Markdown of a preset's page: usage, reduced motion, timing and related presets. */
export function presetMarkdown(page: PresetPageData): string {
  const defaults = page.code.defaults;
  const usage = page.exit ? exitUsageJsx(page.code) : presetJsx(page.code, defaults, "card");
  return pageMarkdown({
    title: page.name,
    description: page.lead,
    body: [
      `Tags: ${page.tags.join(", ")}. Tune it in the playground on [its page](${presetHref(page.name)}).`,
      "",
      "## Usage",
      "",
      "```bash",
      "npx kolamui add motion",
      "```",
      "",
      "Adds `components/motion.tsx` and installs `@kolamui/motion`. Every preset comes with it.",
      "",
      "```tsx",
      usage,
      "```",
      "",
      "```css",
      presetCss(page.code, defaults, "card"),
      "```",
      "",
      "## Reduced motion",
      "",
      page.reducedText,
      "",
      "## Timing",
      "",
      "| Property | Default | Token | Notes |",
      "| --- | --- | --- | --- |",
      ...page.timing.map(
        (row) =>
          `| ${cell(row.property)} | ${cell(row.value)} | ${cell(row.token)} | ${cell(row.notes)} |`,
      ),
      "",
      "## Related presets",
      "",
      ...page.related.map(
        (other) =>
          `- [${other.name}](${markdownUrl(presetHref(other.name))}): ${other.description}`,
      ),
    ].join("\n"),
    siteUrl,
  });
}

/** The component and effect pages, by title, as llms.txt and llms-full.txt list them. */
async function itemPageItems(): Promise<RegistryItem[]> {
  return [...(await componentPageItems()), ...(await effectPageItems())].sort((a, b) =>
    a.title.localeCompare(b.title),
  );
}

/** `/llms.txt` for this build. */
export async function llmsIndexText(): Promise<string> {
  const components = await itemPageItems();
  return llmsIndex({
    docs: [
      ...docsPagesInOrder().map((page) => ({
        title: page.data.title,
        url: page.url,
        summary: page.data.description,
      })),
      coveragePage,
    ],
    // A component's examples follow its line, in the preview's order; an effect's playground
    // takes the place of examples, so it has none.
    components: components.map((item) => ({
      title: item.title,
      url: itemPageUrl(item),
      summary: item.summary,
      examples: componentPage(item.name)?.examples.map((example) => example.title),
    })),
    motion: builtPresetPages().map((page) => ({
      title: page.name,
      url: presetHref(page.name),
      summary: page.lead,
    })),
    siteUrl,
  });
}

/**
 * Every page's Markdown in sidebar order: the content pages, then the component pages, then the
 * motion preset pages.
 */
export async function allPagesMarkdown(): Promise<string[]> {
  const docs = await Promise.all(docsPagesInOrder().map(docsPageMarkdown));
  const components = await itemPageItems();
  return [
    ...docs,
    await coverageMarkdown(),
    ...(await Promise.all(components.map(componentMarkdown))),
    ...builtPresetPages().map(presetMarkdown),
  ];
}

/** `/llms-full.txt` for this build. */
export async function llmsFullText(): Promise<string> {
  return llmsFull(await allPagesMarkdown());
}
