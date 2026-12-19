/**
 * The names of an item's engines: `<name>.engine.ts`, and `<name>-<part>.engine.ts` for an item
 * that splits its engine so an app loads only the part it shows. The main one comes first.
 */
export function engineFiles(files: readonly string[], name: string): string[] {
  const main = `${name}.engine.ts`;
  const parts = files.filter((file) => file.startsWith(`${name}-`) && file.endsWith(".engine.ts"));
  return [...(files.includes(main) ? [main] : []), ...parts.sort()];
}
