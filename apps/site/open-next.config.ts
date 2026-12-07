import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

export default {
  ...defineCloudflareConfig({
    // Every page is built once and never revalidated, so prerendered pages are served exactly as
    // the build wrote them, from the Worker's static assets. The Content Security Policy lists
    // those pages' inline scripts by hash, so they must not be rendered again on request.
    incrementalCache: staticAssetsIncrementalCache,
    enableCacheInterception: true,
  }),
  // The `build` script runs this adapter, so the Next.js build has its own script.
  buildCommand: "pnpm run build:next",
};
