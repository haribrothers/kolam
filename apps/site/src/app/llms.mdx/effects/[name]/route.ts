import { notFound } from "next/navigation";
import { componentMarkdown, effectPageItems } from "@/lib/llms-content";

// `/effects/<name>.md` is rewritten here (next.config.ts). Every effect page's Markdown is built
// ahead of time; any other name is a 404.
export const dynamic = "force-static";
export const dynamicParams = false;

export async function generateStaticParams() {
  return (await effectPageItems()).map((item) => ({ name: item.name }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const item = (await effectPageItems()).find((effect) => effect.name === name);
  if (!item) notFound();
  return new Response(await componentMarkdown(item), {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });
}
