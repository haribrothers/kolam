/** Reads the allowed strings: one per line, blank lines and lines starting with # left out. */
export function readAllowedNames(file: string): Promise<string[]>;
/** Whether `text` still matches `pattern` once every allowed string is removed from it. */
export function mentionsForbidden(text: string, pattern: string, allowed: string[]): boolean;
/** The files under `dir` (relative paths) that mention something the pattern forbids. */
export function scanDirectory(dir: string, pattern: string, allowed: string[]): Promise<string[]>;
/** Whether a file in a tarball must not ship: a source map, a test or a package's own source. */
export function isStray(file: string): boolean;
