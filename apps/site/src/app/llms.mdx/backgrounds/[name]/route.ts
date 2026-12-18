import { notFound } from "next/navigation";
import { effectPageItems, libraryItemMarkdown } from "@/lib/llms-content";

// `/backgrounds/<name>.md` is rewritten here (next.config.ts). Every background page's Markdown is
// built ahead of time; any other name is a 404.
export const dynamic = "force-static";
export const dynamicParams = false;

export async function generateStaticParams() {
  return (await effectPageItems("backgrounds")).map((item) => ({ name: item.name }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ name: string }> }) {
  const markdown = await libraryItemMarkdown("backgrounds", (await params).name);
  if (!markdown) notFound();
  return new Response(markdown, {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });
}
