import { readFile } from "node:fs/promises";
import path from "node:path";
import { fixtureDirectory } from "@internal/testing/fixtures";
import { tokens } from "@kolamui/tokens";
import { describe, expect, it } from "vitest";
import { convertTheme, toOklch } from "./css";
import { shadcnMap } from "./map";

const fixtureCss = () =>
  readFile(path.join(fixtureDirectory("shadcn-next-app"), "app/globals.css"), "utf8");
// A Windows checkout gives the fixture CRLF line endings, which the conversion keeps; the
// assertions below read lines, so they compare with LF.
const convert = (css: string) => {
  const result = convertTheme(css, { tokens, map: shadcnMap.variables, name: "shadcn" });
  return { ...result, css: result.css.replaceAll("\r\n", "\n") };
};

/** The declarations of the first block whose selector line is exactly `selector`. */
function block(css: string, selector: string, from = 0): string {
  const start = css.indexOf(`\n${selector} {\n`, from);
  if (start === -1) throw new Error(`no ${selector} block`);
  return css.slice(start, css.indexOf("\n}", start + 1));
}

describe("US-CLI-38", () => {
  it("converts oklch, hsl, bare HSL triplets, hex and rgb to OKLCH", () => {
    expect(toOklch("oklch(0.577 0.245 27.325)")?.css).toBe("oklch(0.577 0.245 27.325)");
    expect(toOklch("oklch(1 0 0 / 10%)")).toEqual({ css: "oklch(1 0 0 / 10%)", hex: null });
    expect(toOklch("0 0% 100%")?.css).toBe("oklch(1 0 0)");
    expect(toOklch("hsl(0 0% 100%)")?.css).toBe("oklch(1 0 0)");
    expect(toOklch("#000")?.css).toBe("oklch(0 0 0)");
    expect(toOklch("rgb(255, 255, 255)")?.hex).toBe("#FFFFFF");
    expect(toOklch("0.625rem")).toBeNull();
  });

  it("writes a local Kolam theme block after the imports with each variable on its token", async () => {
    const { css } = convert(await fixtureCss());
    const start = css.indexOf("/* kolam:theme local:shadcn */");
    expect(start).toBeGreaterThan(css.indexOf('@import "tw-animate-css";'));
    expect(css).not.toContain("@fontsource");
    const light = block(css, ':where(:root, [data-mode="light"])', start);
    expect(light).toContain("--background: oklch(1 0 0);");
    expect(light).toContain("--surface: oklch(1 0 0);");
    expect(light).toContain("--foreground: oklch(0.145 0 0);");
    expect(light).toContain("--muted: oklch(0.97 0 0);");
    expect(light).toContain("--muted-foreground: oklch(0.556 0 0);");
    expect(light).toContain("--hover: oklch(0.97 0 0);");
    expect(light).toContain("--danger: oklch(0.577 0.245 27.325);");
    expect(light).toContain("--ring: oklch(0.708 0 0);");
    expect(light).toContain("--chart-1: oklch(0.646 0.222 41.116);");
    expect(light).toContain("--focus-ring: 0 0 0 2px var(--background), 0 0 0 4px var(--ring);");
    expect(css).toContain("--k-radius-md: 10px;");
  });

  it("moves .dark values under data-mode dark and keeps the old block in a removal comment", async () => {
    const source = await fixtureCss();
    const { css } = convert(source);
    const dark = block(css, ':where([data-mode="dark"])');
    expect(dark).toContain("--background: oklch(0.145 0 0);");
    expect(dark).toContain("--surface: oklch(0.205 0 0);");
    expect(dark).toContain("--border: oklch(1 0 0 / 10%);");
    expect(css).toContain(
      "/* kolam:migrate remove (shadcn/ui theme, replaced by the kolam:theme block)\n.dark {\n  --background: oklch(0.145 0 0);",
    );
    expect(css).toMatch(/kolam:migrate remove[^\n]*\n:root \{\n {2}--radius: 0\.625rem;/);
    expect(css).toMatch(/kolam:migrate remove[^\n]*\n@custom-variant dark/);
    // Everything that isn't the theme stays as it was.
    expect(css).toContain("@layer base {\n  * {\n    @apply border-border outline-ring/50;");
    expect(css.startsWith('@import "tailwindcss";\n@import "tw-animate-css";\n')).toBe(true);
  });

  it("keeps variables with no Kolam token as they are and lists them", async () => {
    const result = convert(await fixtureCss());
    expect(result.plan.kept).toContain("--brand-glow");
    const compat = result.css.slice(result.css.indexOf("/* kolam:migrate shadcn"));
    expect(block(compat, ":root")).toContain("--brand-glow: oklch(0.82 0.16 75);");
    expect(block(compat, '[data-mode="dark"]')).toContain("--brand-glow: oklch(0.7 0.15 75);");
    const theme = block(compat, "@theme inline");
    expect(theme).toContain("--color-brand-glow: var(--brand-glow);");
    expect(theme).toContain("--color-card: var(--surface);");
    expect(theme).toContain("--color-destructive: var(--danger);");
    expect(theme).toContain("--font-sans: var(--font-geist-sans);");
    expect(theme).not.toContain("--color-background:");
  });

  it("lists text pairs below 4.5:1 as warnings", async () => {
    const { warnings } = convert(await fixtureCss());
    expect(warnings).toContainEqual({
      token: "muted-foreground",
      ground: "muted",
      mode: "light",
      ratio: 4.3,
    });
    expect(warnings.every((w) => w.ratio < 4.5)).toBe(true);
  });

  it("turns .theme-* classes into data-theme blocks", () => {
    const css = [
      '@import "tailwindcss";',
      ":root {\n  --background: 0 0% 100%;\n  --primary: 222.2 47.4% 11.2%;\n}",
      ".theme-blue {\n  --primary: 221.2 83.2% 53.3%;\n}",
      "",
    ].join("\n");
    const result = convert(css);
    expect(result.themes).toEqual(["blue"]);
    expect(block(result.css, '[data-theme="blue"]')).toMatch(
      /--primary: oklch\(0\.5\d+ 0\.2\d+ 26\d/,
    );
    expect(result.css).toMatch(/kolam:migrate remove[^\n]*\n\.theme-blue \{/);
  });
});
