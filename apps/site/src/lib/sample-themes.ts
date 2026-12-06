import { generateScopedThemeBlock, tokens } from "@kolamui/tokens";

/**
 * Acme, the sample theme the "Build on Kolam" page bundles: a brand that only changes semantic
 * tokens, the way a team's own theme would.
 */
const acme = `[data-theme="acme"] {
  color-scheme: light;
  --background: #ffffff;
  --popover: #ffffff;
  --muted: #f1f5f9;
  --primary: #1e3a8a;
  --primary-hover: #1e40af;
  --primary-foreground: #ffffff;
  --accent: #1d4ed8;
  --accent-hover: #1e40af;
  --accent-foreground: #ffffff;
  --accent-text: #1d4ed8;
  --accent-subtle: #eff6ff;
  --ring: #1d4ed8;
  --foreground: #0f172a;
  --muted-foreground: #475569;
  --border: #cbd5e1;
  --surface: #f8fafc;
}`;

/** The scoped theme blocks the page's theme switch needs: Peacock (built in) and Acme. */
export function sampleThemesCss(): string {
  return `${generateScopedThemeBlock(tokens, "peacock")}\n${acme}`;
}
