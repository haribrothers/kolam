import coverage from "@internal/ui/shadcn-coverage.json";
import { markdownComponents } from "@/components/docs/markdown-components";
import { phaseContext, siteEnvironment, siteUrl } from "./build.ts";
import {
  type CoverageEntry,
  coverageLead,
  coverageRows,
  coverageUrl,
  onlyInKolam,
} from "./components/coverage.ts";
import { registryItemDocs } from "./generated-data.ts";
import { llmsFull, llmsIndex, markdownUrl, pageMarkdown } from "./llms.ts";
import { showsMotionPages } from "./motion-pages.ts";
import {
  componentItems,
  componentUrl,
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
 * `/docs/components/<name>`. Effects are left out: their pages are at `/effects/<name>`.
 */
export async function componentPageItems(): Promise<RegistryItem[]> {
  const contentUrls = new Set(docsPagesInOrder().map((page) => page.url));
  return componentItems(await registryItems()).filter(
    (item) => !isEffect(item) && !contentUrls.has(componentUrl(item.name)),
  );
}

/** The effects with a page at `/effects/<name>`: none where this build leaves those pages out. */
export async function effectPageItems(): Promise<RegistryItem[]> {
  if (!showsMotionPages(siteEnvironment, phaseContext)) return [];
  return componentItems(await registryItems()).filter(isEffect);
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
    components: components.map((item) => ({
      title: item.title,
      url: itemPageUrl(item),
      summary: item.summary,
    })),
    siteUrl,
  });
}

/** Every page's Markdown in sidebar order: the content pages, then the component pages. */
export async function allPagesMarkdown(): Promise<string[]> {
  const docs = await Promise.all(docsPagesInOrder().map(docsPageMarkdown));
  const components = await itemPageItems();
  return [
    ...docs,
    await coverageMarkdown(),
    ...(await Promise.all(components.map(componentMarkdown))),
  ];
}

/** `/llms-full.txt` for this build. */
export async function llmsFullText(): Promise<string> {
  return llmsFull(await allPagesMarkdown());
}
