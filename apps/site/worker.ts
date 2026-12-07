// The Worker in front of the site on Cloudflare. It guards the staging registry itself, before
// the Next.js app runs, hands every other request to the app, and gives every HTML page its
// Content Security Policy.
// biome-ignore lint/suspicious/noTsIgnore: the build generates this file
// @ts-ignore
import policies from "./.open-next/content-security-policy.json";
// biome-ignore lint/suspicious/noTsIgnore: the build generates this file
// @ts-ignore
import app from "./.open-next/worker.js";
import {
  createNonce,
  isPrerendered,
  type PagePolicies,
  withNonce,
  withPolicy,
} from "./src/lib/content-security-policy";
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
    const { pathname } = new URL(request.url);
    if (isStagingRegistryPath(pathname)) {
      const refusal = refuseWithoutToken(request, env.KOLAM_REGISTRY_TOKEN);
      if (refusal) return refusal;
      return privateResponse(await env.ASSETS.fetch(request));
    }
    // Prerendered pages are allowed by their scripts' hashes; the rest get a nonce per request.
    const nonce = isPrerendered(policies as PagePolicies, pathname) ? undefined : createNonce();
    const response = await (app as App).fetch(withNonce(request, nonce), env, context);
    return withPolicy(response, policies as PagePolicies, pathname, nonce);
  },
};
