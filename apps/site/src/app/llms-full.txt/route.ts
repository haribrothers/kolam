import { llmsFullText } from "@/lib/llms-content";

// Every published page's Markdown in sidebar order, built once at build time.
export const dynamic = "force-static";

export async function GET() {
  return new Response(await llmsFullText(), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
