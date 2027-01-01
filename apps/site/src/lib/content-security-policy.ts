/**
 * The site's Content Security Policy. The build writes one into every HTML page. Scripts load only
 * from the site itself; an inline script runs only when the build saw it in that page (its sha256 is
 * listed). Nothing is read from or sent to another origin, except what the playground needs and the
 * Type page's opt-in Google Fonts previews.
 */

import { stackBlitzOrigin } from "./playground/security.ts";

export const playgroundRoute = "/playground";
export const typeRoute = "/type";

/** Where the Type page's "Browse all Google Fonts" previews load from: stylesheets, then files. */
export const googleFontsStyles = "https://fonts.googleapis.com";
export const googleFontsFiles = "https://fonts.gstatic.com";

/** Who may show the site in a frame, which only a header can say: the build puts it in `_headers`. */
export const framePolicy = "frame-ancestors 'self'";

export interface PolicyOptions {
  /** `sha256-<base64>` values of the inline scripts the page may run. */
  scriptHashes: readonly string[];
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
    "script-src": ["'self'", ...[...new Set(options.scriptHashes)].map((hash) => `'${hash}'`)],
    // React's style attributes and the editor's runtime styles: styles never run code.
    "style-src": ["'self'", "'unsafe-inline'", ...(options.styleSources ?? [])],
    "img-src": ["'self'", "data:", "blob:"],
    // A clip the reader made here, shown in the page before it is saved.
    "media-src": ["'self'", "blob:"],
    "font-src": ["'self'", "data:", ...(options.fontSources ?? [])],
    "connect-src": ["'self'"],
    "frame-src": options.frameSources ?? ["'self'"],
    "form-action": ["'self'", ...(options.formActions ?? [])],
    "base-uri": ["'self'"],
    "object-src": ["'none'"],
  };
  return Object.entries(directives)
    .map(([name, values]) => `${name} ${values.join(" ")}`)
    .join("; ");
}

/** The policy of the page at a route, from the hashes of its inline scripts. */
export function pagePolicy(
  route: string,
  scriptHashes: readonly string[],
  /** The origin of the playground's Sandpack bundler. */
  bundlerOrigin: string,
): string {
  if (route === playgroundRoute) {
    return contentSecurityPolicy({
      scriptHashes,
      frameSources: [bundlerOrigin],
      formActions: [stackBlitzOrigin],
    });
  }
  if (route === typeRoute) {
    // Only the Type page may preview Google Fonts, and only once its browse switch is on.
    return contentSecurityPolicy({
      scriptHashes,
      styleSources: [googleFontsStyles],
      fontSources: [googleFontsFiles],
    });
  }
  return contentSecurityPolicy({ scriptHashes });
}

/** The route an HTML file answers, from its path in the build. */
export function htmlRoute(file: string): string {
  const route = file.replaceAll("\\", "/").replace(/\.html$/, "");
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
