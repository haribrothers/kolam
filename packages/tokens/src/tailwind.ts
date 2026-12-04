import type { Tokens } from "./types";

/**
 * The Tailwind CSS 4 mapping: an `@theme inline` block that points Tailwind's theme namespaces at
 * the Kolam variables (so `bg-surface`, `rounded-card`, `shadow-overlay`, `h-control` work), and
 * the `dark:` variant that follows `data-mode`. Kolam's own variables are unlayered, so they win
 * over Tailwind's defaults of the same name.
 */
export function generateTailwindTheme(tokens: Tokens): string {
  const lines: string[] = [];
  const map = (themeName: string, kolamName: string) =>
    lines.push(`  --${themeName}: var(--${kolamName});`);

  for (const token of tokens.color.tokens) map(`color-${token.name}`, token.name);

  const radiusNames = [
    ...tokens.radius.tokens.map((t) => t.name),
    ...tokens.aliases.tokens.filter((a) => a.name.startsWith("radius-")).map((a) => a.name),
  ];
  for (const name of radiusNames) map(name, name);

  for (const token of tokens.shadow.tokens) {
    if (token.name.startsWith("shadow-")) map(token.name, token.name);
    else map(`shadow-${token.name}`, token.name);
  }
  map("shadow-pop", "shadow-pop");

  for (const family of Object.keys(tokens.type.families)) map(`font-${family}`, `font-${family}`);
  for (const token of tokens.motion.easing) map(token.name, token.name);

  // Sizes become spacing keys, so h-control, size-icon-md, w-sidebar-width and p-card-padding work.
  const spacing: [string, string][] = [
    ["control", "control-h"],
    ["control-sm", "control-sm"],
    ["control-md", "control-md"],
    ["control-lg", "control-lg"],
    ["card-padding", "card-padding"],
    ["table-row", "table-row"],
    ["inset-gutter", "inset-gutter"],
    ["touch-min", "touch-min"],
  ];
  for (const token of tokens.size.tokens) {
    if (
      !["control-sm", "control-md", "control-lg", "container", "prose", "size-prose"].includes(
        token.name,
      )
    ) {
      spacing.push([token.name, token.name]);
    }
  }
  for (const [themeName, kolamName] of spacing) map(`spacing-${themeName}`, kolamName);
  map("container-prose", "size-prose");
  map("container-page", "container");

  return [
    "/* Kolam tokens for Tailwind CSS 4, generated from tokens.json. Import after kolam.css. */",
    "@custom-variant dark (&:where([data-mode=dark], [data-mode=dark] *));",
    "@theme inline {",
    ...lines,
    "}",
    "",
  ].join("\n");
}
