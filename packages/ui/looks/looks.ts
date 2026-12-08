// Each look is a set of token values. Values may point at theme and mode tokens, so one look
// works in light, dark and high contrast and with every theme. A token a look leaves out keeps
// the component's own default, which is the Flat look.

export type LookId = "flat" | "glass" | "brutal" | "material" | "enterprise";
export type Radius = "none" | "sm" | "md" | "lg" | "full";
export type EffectId = "ripple" | "liquid" | "specular";

export interface Look {
  id: LookId;
  name: string;
  summary: string;
  tokens: Record<string, string>;
  /** Values that differ in dark mode. */
  darkTokens?: Record<string, string>;
  /**
   * Project settings the look proposes when it is picked. The project's own setting always wins
   * afterwards: a look never changes the radius scale itself.
   */
  suggests?: { radius?: Radius; effects?: EffectId[] };
  /**
   * Tokens dropped in high contrast and when people ask for less transparency, so the component
   * falls back to the theme's solid colours and strong borders. Shape tokens stay.
   */
  solid?: string[];
}

const clear = (color: string, amount: number) =>
  `color-mix(in oklab, ${color} ${amount}%, transparent)`;
const tint = (color: string, amount: number, ground: string) =>
  `color-mix(in oklab, ${color} ${amount}%, ${ground})`;

export const looks: Look[] = [
  {
    id: "flat",
    name: "Flat",
    summary: "Today's Kolam: 1 px borders, no card shadows, solid surfaces.",
    tokens: {},
  },
  {
    id: "glass",
    name: "Glass",
    summary: "See-through, blurred chrome, overlays and cards over a colourful page.",
    tokens: {
      "--look-backdrop": [
        `radial-gradient(at 12% 18%, ${clear("var(--chart-1)", 50)} 0, transparent 45%)`,
        `radial-gradient(at 88% 12%, ${clear("var(--chart-3)", 45)} 0, transparent 45%)`,
        `radial-gradient(at 72% 88%, ${clear("var(--chart-2)", 45)} 0, transparent 50%)`,
        `radial-gradient(at 20% 85%, ${clear("var(--chart-5)", 35)} 0, transparent 45%)`,
        "var(--background)",
      ].join(", "),
      // The chrome turns more solid as content scrolls under it (see looks.css).
      "--chrome-alpha": "55%",
      "--chrome-filter": "blur(24px) saturate(180%)",
      "--float-bg": clear("var(--popover)", 58),
      "--float-filter": "blur(24px) saturate(180%)",
      "--float-border-color": clear("var(--foreground)", 12),
      "--glass-refraction": "48",
      "--chrome-border-color": clear("var(--foreground)", 10),
      "--overlay-bg": clear("var(--popover)", 66),
      "--overlay-filter": "blur(28px) saturate(180%)",
      "--overlay-border-color": clear("var(--foreground)", 12),
      "--overlay-shadow":
        "inset 0 1px 0 0 rgb(255 255 255 / 0.35), 0 16px 48px -12px rgb(0 0 0 / 0.35)",
      "--overlay-radius": "var(--radius-2xl)",
      "--card-bg": clear("var(--surface)", 70),
      "--card-filter": "blur(20px) saturate(160%)",
      "--card-border-color": clear("var(--foreground)", 10),
      "--card-shadow": "inset 0 1px 0 0 rgb(255 255 255 / 0.3), 0 8px 24px -12px rgb(0 0 0 / 0.25)",
      "--card-radius": "var(--radius-2xl)",
      "--field-bg": clear("var(--surface)", 60),
      "--field-border-color": clear("var(--foreground)", 16),
      "--button-radius": "var(--radius-pill)",
      "--button-outline-bg": clear("var(--surface)", 55),
      "--button-border-color": clear("var(--foreground)", 14),
      "--tabs-bg": clear("var(--foreground)", 7),
      "--tabs-radius": "var(--radius-pill)",
      "--tabs-tab-radius": "var(--radius-pill)",
      "--tabs-selected-bg": clear("var(--surface)", 85),
    },
    suggests: { effects: ["specular"] },
    solid: [
      "--look-backdrop",
      "--chrome-alpha",
      "--chrome-filter",
      "--chrome-border-color",
      "--float-bg",
      "--float-filter",
      "--float-border-color",
      "--overlay-bg",
      "--overlay-filter",
      "--overlay-border-color",
      "--card-bg",
      "--card-filter",
      "--card-border-color",
      "--field-bg",
      "--field-border-color",
      "--button-outline-bg",
      "--button-border-color",
      "--tabs-bg",
      "--tabs-selected-bg",
    ],
  },
  {
    id: "brutal",
    name: "Brutal",
    summary: "Thick dark borders, hard offset shadows and a press that pushes the button in.",
    tokens: {
      "--look-backdrop": "var(--accent-subtle)",
      "--hard-shadow-color": "var(--foreground)",
      "--border-width-control": "2px",
      "--border-width-surface": "2px",
      "--border-color-control": "var(--foreground)",
      "--border-color-surface": "var(--foreground)",
      "--button-border-width": "2px",
      "--button-border-color": "var(--foreground)",
      "--button-shadow": "3px 3px 0 0 var(--hard-shadow-color)",
      "--button-press-shadow": "0 0 0 0 var(--hard-shadow-color)",
      "--button-press-x": "3px",
      "--button-press-y": "3px",
      "--button-weight": "700",
      "--button-radius": "var(--radius-sm)",
      "--field-radius": "var(--radius-sm)",
      "--field-shadow": "2px 2px 0 0 var(--hard-shadow-color)",
      "--card-shadow": "5px 5px 0 0 var(--hard-shadow-color)",
      "--card-radius": "var(--radius-md)",
      "--overlay-shadow": "6px 6px 0 0 var(--hard-shadow-color)",
      "--overlay-radius": "var(--radius-md)",
      "--tabs-bg": "var(--surface)",
      "--tabs-border-width": "2px",
      "--tabs-border-color": "var(--foreground)",
      "--tabs-radius": "var(--radius-sm)",
      "--tabs-tab-radius": "var(--radius-xs)",
      "--tabs-selected-bg": "var(--foreground)",
      "--tabs-selected-fg": "var(--background)",
      "--tabs-selected-shadow": "0 0 #0000",
      "--tabs-indicator-size": "4px",
    },
    // In dark mode a light shadow reads as a glow, so the hard shadows take the accent.
    solid: ["--look-backdrop"],
    darkTokens: {
      "--hard-shadow-color": "var(--accent)",
    },
  },
  {
    id: "material",
    name: "Material-style",
    summary:
      "Tonal surfaces, pill buttons with a state layer, filled fields, large dialog corners.",
    tokens: {
      "--look-backdrop": tint("var(--accent)", 3, "var(--background)"),
      "--button-radius": "var(--radius-pill)",
      "--button-tracking": "0.01em",
      "--state-hover-opacity": "0.08",
      "--state-press-opacity": "0.1",
      "--field-bg": tint("var(--foreground)", 5, "var(--surface)"),
      "--field-border-width": "0 0 1px 0",
      "--field-border-color": "var(--muted-foreground)",
      "--field-radius": "var(--radius-sm) var(--radius-sm) 0 0",
      "--field-focus-halo": "inset 0 -2px 0 0 var(--ring)",
      "--field-invalid-halo": "inset 0 -2px 0 0 var(--danger)",
      "--card-border-width": "0px",
      "--card-bg": tint("var(--accent)", 6, "var(--surface)"),
      "--card-radius": "var(--radius-xl)",
      "--overlay-border-width": "0px",
      "--overlay-bg": tint("var(--accent)", 8, "var(--popover)"),
      "--overlay-shadow": "0 1px 3px 0 rgb(0 0 0 / 0.3), 0 4px 8px 3px rgb(0 0 0 / 0.15)",
      "--overlay-radius": "var(--radius-sm)",
      "--dialog-radius": "28px",
      "--tabs-bg": "transparent",
      "--tabs-border-width": "1px",
      "--tabs-border-color": "var(--muted-foreground)",
      "--tabs-radius": "var(--radius-pill)",
      "--tabs-tab-radius": "var(--radius-pill)",
      "--tabs-selected-bg": tint("var(--accent)", 22, "var(--surface)"),
      "--tabs-selected-shadow": "0 0 #0000",
      "--tabs-indicator": "var(--primary)",
      "--tabs-indicator-size": "3px",
    },
    suggests: { effects: ["ripple"] },
    solid: ["--look-backdrop", "--card-bg", "--overlay-bg", "--tabs-selected-bg"],
  },
  {
    id: "enterprise",
    name: "Enterprise-sharp",
    summary:
      "Square corners, filled fields with a bottom rule, quiet depth, regular-weight buttons.",
    suggests: { radius: "none" },
    tokens: {
      "--button-weight": "400",
      "--field-bg": "var(--muted)",
      "--field-border-width": "0 0 1px 0",
      "--field-border-color": "var(--muted-foreground)",
      "--field-focus-halo": "inset 0 0 0 2px var(--ring)",
      "--field-invalid-halo": "inset 0 0 0 2px var(--danger)",
      "--card-bg": "var(--surface-2)",
      "--overlay-border-width": "0px",
      "--overlay-shadow": "0 2px 6px 0 rgb(0 0 0 / 0.3)",
      "--tabs-indicator": "var(--primary)",
      "--tabs-indicator-size": "3px",
      "--tabs-selected-shadow": "0 0 #0000",
    },
  },
];

/**
 * The CSS for every look. Tokens are set on the element with data-look and again on any element
 * inside it with data-mode, because a value such as var(--foreground) resolves where it is
 * declared: without the second selector a dark section inside a light page would keep the light
 * colours.
 */
export function looksCss(): string {
  const block = (selectors: string[], tokens: Record<string, string>) =>
    `${selectors.join(",\n")} {\n${Object.entries(tokens)
      .map(([name, value]) => `  ${name}: ${value};`)
      .join("\n")}\n}`;
  return looks
    .flatMap((look) => {
      const id = `[data-look="${look.id}"]`;
      const blocks: string[] = [];
      if (Object.keys(look.tokens).length > 0) {
        blocks.push(block([id, `${id} [data-mode]`], look.tokens));
      }
      if (look.darkTokens) {
        blocks.push(
          block([`${id}[data-mode="dark"]`, `${id} [data-mode="dark"]`], look.darkTokens),
        );
      }
      if (look.solid) {
        // "initial" empties a custom property, so var(--x, fallback) takes the theme's value.
        const reset = Object.fromEntries(look.solid.map((name) => [name, "initial"]));
        const asked = ['[data-theme="high-contrast"]', '[data-transparency="reduce"]'];
        blocks.push(
          block(
            asked.flatMap((when) => [
              `${id}${when}`,
              `${id}${when} [data-mode]`,
              `${id} [data-mode]${when}`,
            ]),
            reset,
          ),
        );
        blocks.push(
          `@media (prefers-reduced-transparency: reduce), (prefers-contrast: more) {\n${block([id, `${id} [data-mode]`], reset)}\n}`,
        );
      }
      return blocks;
    })
    .join("\n\n");
}
