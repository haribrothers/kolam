// The Worker in front of the site on Cloudflare. It guards the staging registry itself, before the
// Next.js app runs, and hands every other request to the app.
//
// Cloudflare gives a Worker one second to start, and reading the whole site takes most of that. So
// only this small file is read at the start, and the site when the first request needs it.
import { isStagingRegistryPath, privateResponse, refuseWithoutToken } from "./src/staging-gate";

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  KOLAM_REGISTRY_TOKEN?: string;
}

export default {
  async fetch(request: Request, env: Env, context: unknown): Promise<Response> {
    if (isStagingRegistryPath(new URL(request.url).pathname)) {
      const refusal = refuseWithoutToken(request, env.KOLAM_REGISTRY_TOKEN);
      if (refusal) return refusal;
      return privateResponse(await env.ASSETS.fetch(request));
    }
    // biome-ignore lint/suspicious/noTsIgnore: scripts/bundle-worker.ts makes this file
    // @ts-ignore
    const site = await import("./site.js");
    return site.default.fetch(request, env, context);
  },
};
