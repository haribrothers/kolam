// The Worker in front of the site on Cloudflare. It guards the staging registry itself, before
// the Next.js app runs, and hands every other request to the app.
// biome-ignore lint/suspicious/noTsIgnore: the build generates this file
// @ts-ignore
import app from "./.open-next/worker.js";
import { isStagingRegistryPath, privateResponse, refuseWithoutToken } from "./src/staging-gate";

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  KOLAM_REGISTRY_TOKEN?: string;
}

interface App {
  fetch(request: Request, env: Env, context: unknown): Promise<Response>;
}

export default {
  async fetch(request: Request, env: Env, context: unknown): Promise<Response> {
    if (isStagingRegistryPath(new URL(request.url).pathname)) {
      const refusal = refuseWithoutToken(request, env.KOLAM_REGISTRY_TOKEN);
      if (refusal) return refusal;
      return privateResponse(await env.ASSETS.fetch(request));
    }
    return (app as App).fetch(request, env, context);
  },
};
