import { markdownComponents } from "@/components/docs/markdown-components";
import { siteUrl } from "./build.ts";
import { registryItemDocs } from "./generated-data.ts";
import { llmsFull, llmsIndex, markdownUrl, pageMarkdown } from "./llms.ts";
import { componentItems, componentUrl, type RegistryItem } from "./registry-items.ts";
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
      `Full page: [${item.title}](${componentUrl(item.name)})`,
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

/**
 * The components with a generated page: those without a content page of their own at
 * `/docs/components/<name>`.
 */
export async function componentPageItems(): Promise<RegistryItem[]> {
  const contentUrls = new Set(docsPagesInOrder().map((page) => page.url));
  return componentItems(await registryItems()).filter(
    (item) => !contentUrls.has(componentUrl(item.name)),
  );
}

/** `/llms.txt` for this build. */
export async function llmsIndexText(): Promise<string> {
  const components = await componentPageItems();
  return llmsIndex({
    docs: docsPagesInOrder().map((page) => ({
      title: page.data.title,
      url: page.url,
      summary: page.data.description,
    })),
    components: components.map((item) => ({
      title: item.title,
      url: componentUrl(item.name),
      summary: item.summary,
    })),
    siteUrl,
  });
}

/** Every page's Markdown in sidebar order: the content pages, then the component pages. */
export async function allPagesMarkdown(): Promise<string[]> {
  const docs = await Promise.all(docsPagesInOrder().map(docsPageMarkdown));
  const components = await componentPageItems();
  return [...docs, ...(await Promise.all(components.map(componentMarkdown)))];
}

/** `/llms-full.txt` for this build. */
export async function llmsFullText(): Promise<string> {
  return llmsFull(await allPagesMarkdown());
}
