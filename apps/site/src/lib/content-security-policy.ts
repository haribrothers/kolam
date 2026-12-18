/**
 * The site's Content Security Policy. Every HTML page gets one from the Worker in front of the
 * site. Scripts load only from the site itself; an inline script runs only when the build saw it
 * in that page (its sha256 is listed) or when it carries the request's nonce, which Next.js adds
 * to the scripts of pages rendered on request. Nothing is read from or sent to another origin,
 * except what the playground needs and the Type page's opt-in Google Fonts previews.
 */

import { stackBlitzOrigin } from "./playground/security.ts";

/** What the build found in its prerendered pages: each page's inline script hashes. */
export interface PagePolicies {
  /** Hashes every page may run, such as the theme script, which pages rendered on request also have. */
  always: string[];
  /** Each prerendered page's inline script hashes, by route, such as `/docs/components/button`. */
  pages: Record<string, string[]>;
  /** The origin of the playground's Sandpack bundler. */
  bundlerOrigin: string;
}

/** The routes Next.js renders a missing page and a server error with. */
export const notFoundRoute = "/_not-found";
export const serverErrorRoute = "/_global-error";
export const playgroundRoute = "/playground";
export const typeRoute = "/type";

/** Where the Type page's "Browse all Google Fonts" previews load from: stylesheets, then files. */
export const googleFontsStyles = "https://fonts.googleapis.com";
export const googleFontsFiles = "https://fonts.gstatic.com";

export interface PolicyOptions {
  /** `sha256-<base64>` values of the inline scripts the page may run. */
  scriptHashes: readonly string[];
  /** The request's nonce, for scripts of a page rendered on request. */
  nonce?: string;
  /** Frames the page may show; the site's own pages by default. */
  frameSources?: readonly string[];
  /** Where the page's forms may post, besides the site. */
  formActions?: readonly string[];
  /** Other origins the page may load stylesheets from. */
  styleSources?: readonly string[];
  /** Other origins the page may load fonts from. */
  fontSources?: readonly string[];
}

export function contentSecurityPolicy(options: PolicyOptions): string {
  const directives: Record<string, readonly string[]> = {
    "default-src": ["'self'"],
    "script-src": [
      "'self'",
      ...[...new Set(options.scriptHashes)].map((hash) => `'${hash}'`),
      ...(options.nonce ? [`'nonce-${options.nonce}'`] : []),
    ],
    // React's style attributes and the editor's runtime styles: styles never run code.
    "style-src": ["'self'", "'unsafe-inline'", ...(options.styleSources ?? [])],
    "img-src": ["'self'", "data:", "blob:"],
    // A clip the reader made here, shown in the page before it is saved.
    "media-src": ["'self'", "blob:"],
    "font-src": ["'self'", "data:", ...(options.fontSources ?? [])],
    "connect-src": ["'self'"],
    "frame-src": options.frameSources ?? ["'self'"],
    "form-action": ["'self'", ...(options.formActions ?? [])],
    "frame-ancestors": ["'self'"],
    "base-uri": ["'self'"],
    "object-src": ["'none'"],
  };
  return Object.entries(directives)
    .map(([name, values]) => `${name} ${values.join(" ")}`)
    .join("; ");
}

/** The policy for one HTML response, from the route it answered and how it answered. */
export function pagePolicy(
  policies: PagePolicies,
  pathname: string,
  status: number,
  nonce?: string,
): string {
  const route = policyRoute(pathname, status);
  const scriptHashes = [...policies.always, ...(policies.pages[route] ?? [])];
  if (route === playgroundRoute) {
    return contentSecurityPolicy({
      scriptHashes,
      nonce,
      frameSources: [policies.bundlerOrigin],
      formActions: [stackBlitzOrigin],
    });
  }
  if (route === typeRoute) {
    // Only the Type page may preview Google Fonts, and only once its browse switch is on.
    return contentSecurityPolicy({
      scriptHashes,
      nonce,
      styleSources: [googleFontsStyles],
      fontSources: [googleFontsFiles],
    });
  }
  return contentSecurityPolicy({ scriptHashes, nonce });
}

/** The prerendered page whose scripts an answer carries: the page itself, or the error page. */
export function policyRoute(pathname: string, status: number): string {
  if (status >= 500) return serverErrorRoute;
  if (status === 404) return notFoundRoute;
  return pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
}

/**
 * Whether the build prerendered the page. Its scripts are the same on every request, so their
 * hashes allow them and it gets no nonce: Next.js may answer concurrent requests for a static page
 * with one render, which would hand a later request an earlier request's nonce.
 */
export function isPrerendered(policies: PagePolicies, pathname: string): boolean {
  const route = policyRoute(pathname, 200);
  return !route.startsWith("/_") && Object.hasOwn(policies.pages, route);
}

/** The route a prerendered HTML file answers, from its path under the build's app folder. */
export function htmlRoute(file: string): string {
  const route = file
    .replaceAll("\\", "/")
    .replace(/\.html$/, "")
    .replace(/(^|\/)\([^/)]+\)(?=\/|$)/g, "");
  if (route === "index" || route === "") return "/";
  return `/${route.replace(/^\/+/, "").replace(/\/index$/, "")}`;
}

/** The text of every inline script in a page, in order. Scripts with a `src` are left out. */
export function inlineScripts(html: string): string[] {
  const scripts: string[] = [];
  for (const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const attributes = match[1] ?? "";
    if (/\ssrc\s*=/i.test(attributes)) continue;
    // JSON data blocks never run, so no policy needs to allow them.
    const type = /\stype\s*=\s*["']?([^"'\s>]+)/i.exec(attributes)?.[1]?.toLowerCase();
    if (type && type !== "module" && !type.includes("javascript")) continue;
    scripts.push(match[2] ?? "");
  }
  return scripts;
}

/**
 * The request the app renders. A page rendered on request reads its nonce from this header, as
 * Next.js does, and adds it to its scripts; a nonce the visitor sent is never passed on.
 */
export function withNonce(request: Request, nonce: string | undefined): Request {
  const headers = new Headers(request.headers);
  headers.delete("Content-Security-Policy");
  headers.delete("Content-Security-Policy-Report-Only");
  if (nonce) headers.set("Content-Security-Policy", `script-src 'nonce-${nonce}'`);
  return new Request(request, { headers });
}

/** A fresh nonce: 16 random bytes in base64. */
export function createNonce(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return btoa(String.fromCharCode(...bytes));
}

/** Adds the page's policy to an HTML response; other responses pass through unchanged. */
export function withPolicy(
  response: Response,
  policies: PagePolicies,
  pathname: string,
  nonce: string | undefined,
): Response {
  if (!(response.headers.get("content-type") ?? "").includes("text/html")) return response;
  const result = new Response(response.body, response);
  result.headers.set(
    "Content-Security-Policy",
    pagePolicy(policies, pathname, response.status, nonce),
  );
  return result;
}
