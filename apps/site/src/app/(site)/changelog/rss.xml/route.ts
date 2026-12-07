import { siteUrl } from "@/lib/build";
import { changelogFeed } from "@/lib/changelog";
import { changelogReleases } from "@/lib/site-pages";

// Built once at build time from the release files, like the page itself.
export const dynamic = "force-static";

export function GET() {
  return new Response(changelogFeed(changelogReleases(), siteUrl), {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
}
