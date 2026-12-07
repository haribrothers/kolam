/**
 * What the playground page may reach beyond the site's own files: the one frame it shows is
 * Sandpack's bundler, whose origin carries the client's version, and the one place it posts a
 * form to is StackBlitz, which "Open in StackBlitz" does. The sandbox's code and its npm downloads
 * run inside the bundler's frame, on the bundler's origin, never on the site.
 */

/** The origin the Sandpack client of a given version loads its bundler from. */
export function sandpackBundlerOrigin(clientVersion: string): string {
  return `https://${clientVersion.replaceAll(".", "-")}-sandpack.codesandbox.io`;
}

/** Where the StackBlitz SDK posts a new project. */
export const stackBlitzOrigin = "https://stackblitz.com";
