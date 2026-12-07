import { notFound } from "next/navigation";
import {
  componentMarkdown,
  componentPageItems,
  componentsIndexMarkdown,
  coverageMarkdown,
  docsPageMarkdown,
} from "@/lib/llms-content";
import { source } from "@/lib/source";

// `/docs/<slug>.md` is rewritten here (next.config.ts). Every page's Markdown is built ahead of
// time; any other path is a 404.
export const dynamic = "force-static";
export const dynamicParams = false;

export async function generateStaticParams() {
  const components = await componentPageItems();
  return [
    ...source.generateParams(),
    { slug: ["components"] },
    { slug: ["components", "shadcn"] },
    ...components.map((item) => ({ slug: ["components", item.name] })),
  ];
}

const markdown = (text: string) =>
  new Response(text, { headers: { "Content-Type": "text/markdown; charset=utf-8" } });

export async function GET(_request: Request, { params }: { params: Promise<{ slug?: string[] }> }) {
  const slug = (await params).slug ?? [];
  const page = source.getPage(slug);
  if (page) return markdown(await docsPageMarkdown(page));
  if (slug[0] === "components") {
    const components = await componentPageItems();
    if (slug.length === 1) return markdown(componentsIndexMarkdown(components));
    if (slug.length === 2 && slug[1] === "shadcn") return markdown(await coverageMarkdown());
    const item = slug.length === 2 ? components.find((c) => c.name === slug[1]) : undefined;
    if (item) return markdown(await componentMarkdown(item));
  }
  notFound();
}
