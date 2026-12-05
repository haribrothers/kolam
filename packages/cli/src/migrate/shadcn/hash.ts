import { createHash } from "node:crypto";

/**
 * A component file as the registry published it, whatever the project's aliases and RSC setting:
 * line endings are LF, `"use client"` is gone, import paths to ui, hooks and lib files use the
 * default `@/` aliases, and trailing spaces and outer blank lines are trimmed. Installing a
 * component rewrites exactly these things, so two copies of one published version normalise to
 * the same text.
 */
export function normalizeComponent(source: string): string {
  return source
    .replace(/^\s+/, "")
    .replace(/\r\n?/g, "\n")
    .replace(/^\s*["']use client["'];?[ \t]*\n/m, "")
    .replace(
      /(\bfrom\s+|\bimport\s*\(\s*|\bimport\s+)(["'])([^"'\n]+)\2/g,
      (_m, lead, quote, spec) => {
        return `${lead}${quote}${canonicalSpecifier(spec)}${quote}`;
      },
    )
    .split("\n")
    .map((line) => line.replace(/[ \t]+$/, ""))
    .join("\n")
    .trim()
    .concat("\n");
}

function canonicalSpecifier(spec: string): string {
  if (spec === "cn" || /(?:^|\/)lib\/utils$/.test(spec)) return "@/lib/utils";
  const ui = /(?:^|\/)ui\/([\w.-]+)$/.exec(spec);
  if (ui) return `@/components/ui/${ui[1]}`;
  const hook = /(?:^|\/)hooks\/([\w.-]+)$/.exec(spec);
  if (hook) return `@/hooks/${hook[1]}`;
  const lib = /^(?:@\/|~\/|\.{1,2}\/).*\blib\/([\w.-]+)$/.exec(spec);
  if (lib) return `@/lib/${lib[1]}`;
  return spec;
}

/** The hash a mapping table stores for one published version of a component file. */
export function componentHash(source: string): string {
  return createHash("sha256").update(normalizeComponent(source)).digest("hex").slice(0, 16);
}

/** A short hash of one normalised line, for comparing a file with a known version line by line. */
function lineHash(line: string): string {
  return createHash("sha256").update(line).digest("hex").slice(0, 6);
}

/** Lines that say something about the component: not imports, not short punctuation. */
const meaningful = (line: string) => line.length >= 16 && !line.startsWith("import ");

/** The distinct line hashes of a file, which the mapping table keeps for the newest version. */
export function fingerprint(source: string): string[] {
  const lines = normalizeComponent(source)
    .split("\n")
    .map((l) => l.trim())
    .filter(meaningful);
  return [...new Set(lines.map(lineHash))].sort();
}

/** The share of a known version's lines (as a fingerprint) that a file still contains, 0 to 1. */
export function similarity(source: string, known: readonly string[]): number {
  if (known.length === 0) return 0;
  const mine = new Set(fingerprint(source));
  return known.filter((h) => mine.has(h)).length / known.length;
}
