import { searchEntries } from "@/lib/search-index";
import { buildSearchDocuments } from "@/lib/site-content";

// What the search dialog shows for each result (title, group, path), built with the index.
export const dynamic = "force-static";
export const revalidate = false;

export async function GET() {
  return Response.json({ entries: searchEntries(await buildSearchDocuments()) });
}
