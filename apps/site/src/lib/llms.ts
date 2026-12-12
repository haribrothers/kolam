/**
 * The docs for language models: `/llms.txt` (an index of every page's Markdown), `/llms-full.txt`
 * (every page's Markdown in sidebar order) and `/docs/<slug>.md` (one page).
 */

export const llmsTitle = "# Kolam";
export const llmsSummary =
  "> React components, blocks and themes on Base UI or Radix and Tailwind CSS 4.";

/** The Markdown copy of a docs page: `/docs/installation` → `/docs/installation.md`. */
export function markdownUrl(url: string): string {
  return `${url.replace(/\/$/, "")}.md`;
}

export interface LlmsLink {
  title: string;
  url: string;
  summary?: string | undefined;
  /** A component page's examples, in the order its preview offers them. */
  examples?: readonly string[] | undefined;
}

/** A page's line: its Markdown link and summary, then, for a component, its examples indented. */
function line(link: LlmsLink, siteUrl: string): string {
  const summary = link.summary ? `: ${link.summary.replace(/\s+/g, " ").trim()}` : "";
  const examples =
    link.examples && link.examples.length > 0 ? `\n  Examples: ${link.examples.join(", ")}` : "";
  return `- [${link.title}](${siteUrl}${markdownUrl(link.url)})${summary}${examples}`;
}

/**
 * `/llms.txt`: the title, the one-line summary, then the docs pages, the components and the
 * motion presets.
 */
export function llmsIndex({
  docs,
  components,
  motion = [],
  siteUrl,
}: {
  docs: readonly LlmsLink[];
  components: readonly LlmsLink[];
  motion?: readonly LlmsLink[];
  siteUrl: string;
}): string {
  return [
    llmsTitle,
    "",
    llmsSummary,
    "",
    "## Docs",
    "",
    ...docs.map((link) => line(link, siteUrl)),
    ...(components.length > 0
      ? ["", "## Components", "", ...components.map((link) => line(link, siteUrl))]
      : []),
    ...(motion.length > 0
      ? ["", "## Motion presets", "", ...motion.map((link) => line(link, siteUrl))]
      : []),
    "",
  ].join("\n");
}

/** `/llms-full.txt`: every page's Markdown, in sidebar order, separated by rules. */
export function llmsFull(pages: readonly string[]): string {
  return `${[`${llmsTitle}\n\n${llmsSummary}`, ...pages.map((page) => page.trim())].join("\n\n---\n\n")}\n`;
}

/** Links to other pages become absolute, so the Markdown reads the same wherever it is pasted. */
export function absoluteLinks(markdown: string, siteUrl: string): string {
  return markdown.replace(/\]\((\/[^)\s]*)\)/g, (_match, path: string) => `](${siteUrl}${path})`);
}

/** A page's Markdown: its title, its lead as a quote, then its content. */
export function pageMarkdown({
  title,
  description,
  body,
  siteUrl,
}: {
  title: string;
  description?: string | undefined;
  body: string;
  siteUrl: string;
}): string {
  const lead = description ? `> ${description.replace(/\s+/g, " ").trim()}\n\n` : "";
  return `# ${title}\n\n${lead}${absoluteLinks(body.trim(), siteUrl)}\n`;
}
