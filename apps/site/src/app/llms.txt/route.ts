import { siteUrl } from "@/lib/build";
import { pagesInOrder } from "@/lib/page-tree";
import { source } from "@/lib/source";

// Built once at build time from the pages this build publishes, so hidden pages are never listed.
export const dynamic = "force-static";

export function GET() {
  const pages = pagesInOrder(source.getPageTree().children)
    .map((item) => source.getNodePage(item))
    .filter((page) => page !== undefined);
  const lines = [
    "# Kolam",
    "",
    "> React components, blocks and themes on Base UI or Radix and Tailwind CSS 4.",
    "",
    "## Docs",
    "",
    ...pages.map((page) => {
      const summary = page.data.description ? `: ${page.data.description}` : "";
      return `- [${page.data.title}](${siteUrl}${page.url})${summary}`;
    }),
    "",
  ];
  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
