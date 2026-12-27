import { startersBehind } from "@/lib/starter-mirrors";

export const dynamic = "force-dynamic";

/** The starters whose repository waits for its next sync. Kept for a few minutes, so a busy page asks GitHub once. */
export async function GET() {
  return Response.json(
    { behind: await startersBehind() },
    { headers: { "Cache-Control": "public, max-age=300, s-maxage=300" } },
  );
}
