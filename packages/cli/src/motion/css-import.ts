import path from "node:path";

// A custom motion preset's CSS is imported by the project's CSS file (`tailwind.css` in
// kolam.json), with a path relative to that file. `kolam motion new` and `kolam add` add the
// import once; `kolam remove` takes it out with the preset's files.

/** `./lib/motion/drop-in.css`: a project file as the CSS file imports it. Both paths are relative to the project. */
export function importSpecifier(cssPath: string, file: string): string {
  const relative = path.posix.relative(path.posix.dirname(cssPath), file);
  return relative.startsWith(".") ? relative : `./${relative}`;
}

const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** The `@import` of a specifier (written with or without its leading `./`), with its line break. */
function importOf(specifier: string): RegExp {
  const bare = escaped(specifier.replace(/^\.\//, ""));
  return new RegExp(
    `^[ \\t]*@import\\s+(?:url\\(\\s*)?["'](?:\\./)?${bare}["']\\s*\\)?[^;\\n]*;[ \\t]*\\r?\\n?`,
    "m",
  );
}

/** Blanks out comments, keeping every character where it was. */
function withoutComments(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, (block) => block.replace(/[^\n]/g, " "));
}

/** True when the CSS file already imports the specifier. */
export function hasImport(css: string, specifier: string): boolean {
  return importOf(specifier).test(withoutComments(css));
}

/**
 * Adds `@import "<specifier>";` after the file's last import (imports come before every other
 * rule), or at the top of a file with none. A file that already imports it comes back unchanged,
 * and a file with Windows line endings keeps them.
 */
export function addImport(css: string, specifier: string): string {
  if (hasImport(css, specifier)) return css;
  const eol = css.includes("\r\n") ? "\r\n" : "\n";
  const line = `@import "${specifier}";${eol}`;
  let at = 0;
  for (const match of withoutComments(css).matchAll(/^[ \t]*@import\b[^;]*;[^\n]*\n?/gm)) {
    at = match.index + match[0].length;
  }
  const before = css.slice(0, at);
  return `${before}${before === "" || before.endsWith("\n") ? "" : eol}${line}${css.slice(at)}`;
}

/** Takes the import of a specifier out of the file; a file without it comes back unchanged. */
export function removeImport(css: string, specifier: string): string {
  const found = importOf(specifier).exec(withoutComments(css));
  return found ? `${css.slice(0, found.index)}${css.slice(found.index + found[0].length)}` : css;
}
