import { createSearchAPI } from "fumadocs-core/search/server";
import { searchParams } from "@/lib/search";
import { oramaIndexes, searchIndexOptions } from "@/lib/search-index";
import { buildSearchDocuments } from "@/lib/site-content";

// The Orama index, built once at build time and searched in the browser. It holds only what this
// build publishes, so pages and items left out of the build have no search entry.
export const dynamic = "force-static";
export const revalidate = false;

const search = createSearchAPI("simple", {
  indexes: async () => oramaIndexes(await buildSearchDocuments()),
  search: searchParams,
  ...searchIndexOptions,
});

export const GET = search.staticGET;
