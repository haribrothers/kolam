import { readFileSync } from "node:fs";
import { tokens } from "@kolamui/tokens";
import { describe, expect, it } from "vitest";
import { scaleTable, scaleTableMarkdown } from "./typography-docs";

const page = readFileSync(new URL("../../content/docs/typography.mdx", import.meta.url), "utf8");

describe("US-TOK-27 the typography docs", () => {
  it("covers the font roles, the scale, changing fonts, self-hosting and Indian scripts", () => {
    expect(page.match(/^## .+$/gm)).toEqual([
      "## Three font roles",
      "## The type scale",
      "## Change the fonts",
      "## Self-hosted fonts",
      "## Indian scripts",
    ]);
    for (const text of [
      "--font-heading",
      "--font-sans",
      "--font-mono",
      "npx kolamui theme set font=fraunces/inter/jetbrains-mono",
      "npx kolamui init --font fraunces/inter/jetbrains-mono",
      "### By hand",
      "font-src 'self'",
      "(/type)",
      "noto-sans-devanagari",
      "noto-sans-tamil",
      "npx kolamui theme set indic=off",
      "at least 1.4",
      "letter-spacing 0",
    ]) {
      expect(page, text).toContain(text);
    }
  });

  it("lists every type token with its size, line height, weight and role", () => {
    const rows = scaleTable(tokens.type);
    expect(rows).toHaveLength(14);
    expect(rows[0]).toEqual({
      token: ".display-xl",
      size: "60 / 1.04",
      weight: 600,
      tracking: "-3.5%",
      font: "Heading",
      usedFor: "Landing heroes",
    });
    expect(rows.find((row) => row.token === ".overline")?.tracking).toBe("+6%");
    expect(rows.at(-1)).toMatchObject({ token: ".code", size: "13 / 1.7", font: "Code" });
    expect(scaleTableMarkdown(tokens.type)).toContain("| `.ui` | 14 / 20 | 400 | 0 | Body |");
  });
});
