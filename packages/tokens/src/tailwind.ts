import type { Tokens } from "./types";

/**
 * The Tailwind CSS 4 mapping: an `@theme inline` block that points Tailwind's theme namespaces at
 * the Kolam variables (so `bg-surface`, `rounded-card`, `shadow-overlay`, `h-control` work), and
 * the `dark:` variant that follows `data-mode`. Kolam's own variables are unlayered, so they win
 * over Tailwind's defaults of the same name. With `prefixed`, values that never change with the
 * mode point straight at their `--k-` primitive, as in a project's theme block.
 */
export function generateTailwindTheme(
  tokens: Tokens,
  options: { prefixed?: boolean } = {},
): string {
  const lines: string[] = [];
  const map = (themeName: string, kolamName: string) =>
    lines.push(`  --${themeName}: var(--${kolamName});`);
  const primitive = (themeName: string, kolamName: string) =>
    map(themeName, options.prefixed ? `k-${kolamName}` : kolamName);

  for (const token of tokens.color.tokens) map(`color-${token.name}`, token.name);

  for (const token of tokens.radius.tokens) primitive(token.name, token.name);
  for (const alias of tokens.aliases.tokens) {
    if (alias.name.startsWith("radius-")) map(alias.name, alias.name);
  }

  for (const token of tokens.shadow.tokens) {
    if (token.name.startsWith("shadow-")) map(token.name, token.name);
    else map(`shadow-${token.name}`, token.name);
  }
  map("shadow-pop", "shadow-pop");

  for (const family of Object.keys(tokens.type.families)) {
    primitive(`font-${family}`, `font-${family}`);
  }
  for (const token of tokens.motion.easing) primitive(token.name, token.name);
  // Durations become transition-duration keys, so duration-base and duration-fast work.
  for (const token of tokens.motion.duration) {
    primitive(`transition-duration-${token.name.replace(/^duration-/, "")}`, token.name);
  }

  // Sizes become spacing keys, so h-control, size-icon-md, w-sidebar-width and p-card-padding work.
  // The density values follow data-density, so they stay canonical.
  map("spacing-control", "control-h");
  map("spacing-card-padding", "card-padding");
  map("spacing-table-row", "table-row");
  const containers = ["container", "prose", "size-prose"];
  const fixed = [
    ...tokens.size.tokens.map((t) => t.name).filter((name) => !containers.includes(name)),
    "inset-gutter",
    "touch-min",
  ];
  for (const name of fixed) primitive(`spacing-${name}`, name);
  primitive("container-prose", "size-prose");
  primitive("container-page", "container");

  return [
    "/* Kolam tokens for Tailwind CSS 4, generated from tokens.json. Import after kolam.css. */",
    '@custom-variant dark (&:where([data-mode="dark"], [data-mode="dark"] *));',
    "@theme inline {",
    ...lines,
    "}",
    "",
  ].join("\n");
}
