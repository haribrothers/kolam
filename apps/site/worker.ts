// Staging's Worker. It only guards the staging registry; every other request is a file, which
// Cloudflare serves without running it. The public site has no Worker at all.
import { isStagingRegistryPath, privateResponse, refuseWithoutToken } from "./src/staging-gate";

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  KOLAM_REGISTRY_TOKEN?: string;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (!isStagingRegistryPath(new URL(request.url).pathname)) return env.ASSETS.fetch(request);
    const refusal = refuseWithoutToken(request, env.KOLAM_REGISTRY_TOKEN);
    return refusal ?? privateResponse(await env.ASSETS.fetch(request));
  },
};
