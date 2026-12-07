/**
 * The playground page's Content Security Policy. The page itself loads only this site's files;
 * the one frame it may show is Sandpack's bundler, whose origin carries the client's version, and
 * the one place it may post a form to is StackBlitz, which "Open in StackBlitz" does. The sandbox's
 * code and its npm downloads run inside the bundler's frame, on the bundler's origin, never here.
 */

/** The origin the Sandpack client of a given version loads its bundler from. */
export function sandpackBundlerOrigin(clientVersion: string): string {
  return `https://${clientVersion.replaceAll(".", "-")}-sandpack.codesandbox.io`;
}

/** Where the StackBlitz SDK posts a new project. */
export const stackBlitzOrigin = "https://stackblitz.com";

export function playgroundContentSecurityPolicy(options: {
  bundlerOrigin: string;
  /** The development server evaluates code for hot reloading. */
  development?: boolean;
}): string {
  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    // Next.js streams the page with inline scripts, and the theme script runs before paint.
    "script-src": ["'self'", "'unsafe-inline'", ...(options.development ? ["'unsafe-eval'"] : [])],
    // The editor writes its styles at runtime.
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": ["'self'", "data:", "blob:"],
    "font-src": ["'self'", "data:"],
    "connect-src": ["'self'"],
    "frame-src": [options.bundlerOrigin],
    "form-action": ["'self'", stackBlitzOrigin],
    "frame-ancestors": ["'self'"],
    "base-uri": ["'self'"],
    "object-src": ["'none'"],
  };
  return Object.entries(directives)
    .map(([name, values]) => `${name} ${values.join(" ")}`)
    .join("; ");
}
