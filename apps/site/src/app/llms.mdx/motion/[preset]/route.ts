import { notFound } from "next/navigation";
import { presetMarkdown } from "@/lib/llms-content";
import { builtPresetPage, builtPresetPages } from "@/lib/preset-pages";

// `/motion/<preset>.md` is rewritten here (next.config.ts). Every preset page's Markdown is built
// ahead of time; any other name is a 404.
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return builtPresetPages().map((page) => ({ preset: page.name }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ preset: string }> }) {
  const page = builtPresetPage((await params).preset);
  if (!page) notFound();
  return new Response(presetMarkdown(page), {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });
}
