import { defineCloudflareConfig } from "@opennextjs/cloudflare";

export default {
  ...defineCloudflareConfig(),
  // The `build` script runs this adapter, so the Next.js build has its own script.
  buildCommand: "pnpm run build:next",
};
