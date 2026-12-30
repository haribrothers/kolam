// The Next.js app in the Worker: it answers every request the front of the Worker hands on, and
// gives every HTML page its Content Security Policy and tells browsers to ask for a newer page before
// they use a stored one. scripts/bundle-worker.ts makes this one file.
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
import { withFreshPage } from "./src/lib/page-cache";

interface App {
  fetch(request: Request, env: unknown, context: unknown): Promise<Response>;
}

export default {
  async fetch(request: Request, env: unknown, context: unknown): Promise<Response> {
    const { pathname } = new URL(request.url);
    // Prerendered pages are allowed by their scripts' hashes; the rest get a nonce per request.
    const nonce = isPrerendered(policies as PagePolicies, pathname) ? undefined : createNonce();
    const response = await (app as App).fetch(withNonce(request, nonce), env, context);
    return withPolicy(withFreshPage(response), policies as PagePolicies, pathname, nonce);
  },
};
