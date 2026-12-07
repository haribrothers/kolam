import { CSPProvider } from "@base-ui/react/csp-provider";
import { headers } from "next/headers";
import type { ReactNode } from "react";

/**
 * Previews render on each request, so their inline scripts run by the request's nonce, which the
 * Worker hands Next.js in the request's Content-Security-Policy header. Base UI's own inline
 * scripts, such as the slider's before hydration, take it from here.
 */
export default async function PreviewLayout({ children }: { children: ReactNode }) {
  const policy = (await headers()).get("content-security-policy") ?? "";
  const nonce = /'nonce-([^']+)'/.exec(policy)?.[1];
  return <CSPProvider nonce={nonce}>{children}</CSPProvider>;
}
