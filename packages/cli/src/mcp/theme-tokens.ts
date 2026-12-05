/** Token values by name (without the leading `--`), for each colour mode. */
export interface ThemeTokenValues {
  light: Record<string, string>;
  dark: Record<string, string>;
}

const lightSelectors = new Set([":root", ':where(:root, [data-mode="light"])']);
const darkSelectors = new Set([':where([data-mode="dark"])']);

/**
 * Reads the semantic token values out of a theme block. Primitives (`--k-*`) are not listed on
 * their own; a token that points at one gets the primitive's value, so every value is concrete.
 * Light values come from `:root` and the light-mode rule, dark values from the dark-mode rule.
 */
export function readThemeTokens(block: string): ThemeTokenValues {
  const primitives: Record<string, string> = {};
  const light: Record<string, string> = {};
  const dark: Record<string, string> = {};
  const stack: string[] = [];
  for (const raw of block.split(/\r?\n/)) {
    const line = raw.trim();
    if (line.startsWith("/*") || line === "") continue;
    if (line.endsWith("{")) {
      stack.push(line.slice(0, -1).trim());
      continue;
    }
    if (line.startsWith("}")) {
      stack.pop();
      continue;
    }
    const declaration = /^--([\w-]+)\s*:\s*(.+?);?$/.exec(line);
    if (!declaration || stack.length !== 1) continue;
    const [, name, value] = declaration as unknown as [string, string, string];
    const selector = stack[0] as string;
    if (name.startsWith("k-")) {
      primitives[name] = value;
      continue;
    }
    if (lightSelectors.has(selector)) light[name] = value;
    else if (darkSelectors.has(selector)) dark[name] = value;
  }
  const resolve = (value: string) =>
    value.replace(/var\(--(k-[\w-]+)\)/g, (match, name: string) => primitives[name] ?? match);
  const resolved = (values: Record<string, string>) =>
    Object.fromEntries(Object.entries(values).map(([name, value]) => [name, resolve(value)]));
  return { light: resolved(light), dark: resolved(dark) };
}
