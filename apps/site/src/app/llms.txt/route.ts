import { llmsIndexText } from "@/lib/llms-content";

// Built once at build time from the pages and items this build publishes, so hidden pages are
// never listed.
export const dynamic = "force-static";

export async function GET() {
  return new Response(await llmsIndexText(), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
