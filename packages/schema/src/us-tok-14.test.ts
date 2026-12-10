import { describe, expect, it } from "vitest";
import { isThemeTokens, kolamJson, registryItem, registryManifest } from "./index";

const hash = `sha256-${"A".repeat(43)}=`;

describe("US-TOK-14 looks in kolam.json and the registry", () => {
  it("defaults kolam.json look to flat and takes a built-in or installed look", () => {
    expect(kolamJson.parse({ tailwind: { css: "app/globals.css" } }).look).toBe("flat");
    for (const look of ["glass", "enterprise", "neon-glow", "@acme/neon", "custom"]) {
      expect(kolamJson.safeParse({ tailwind: { css: "a.css" }, look }).success, look).toBe(true);
    }
    expect(kolamJson.safeParse({ tailwind: { css: "a.css" }, look: "Neon Glow" }).success).toBe(
      false,
    );
  });

  it("accepts a look item with its tokens, dark values, solid list and suggestions", () => {
    const item = registryItem.parse({
      name: "neon",
      kind: "look",
      version: "1.0.0",
      title: "Neon",
      files: [],
      tokens: { "--button-shadow": "0 0 12px var(--accent)", "--card-bg": "var(--muted)" },
      darkTokens: { "--card-bg": "var(--surface-2)" },
      solid: ["--card-bg"],
      suggests: { motionScheme: "snappy", effects: ["ripple"] },
    });
    expect(item.kind).toBe("look");
    expect(item.tokens && isThemeTokens(item.tokens)).toBe(false);
    expect(registryItem.safeParse({ ...item, suggests: { motionScheme: "bouncy" } }).success).toBe(
      false,
    );
    expect(registryItem.safeParse({ ...item, solid: ["card-bg"] }).success).toBe(false);
  });

  it("keeps theme tokens per mode", () => {
    const theme = registryItem.parse({
      name: "sea",
      kind: "theme",
      version: "1.0.0",
      title: "Sea",
      files: [{ path: "x", target: "lib", content: "", sha256: hash }],
      tokens: { light: { "--accent": "#2F6FB0" } },
    });
    expect(theme.tokens && isThemeTokens(theme.tokens)).toBe(true);
  });

  it("needs a look's tokens in the manifest, and no files", () => {
    const base = { name: "neon", kind: "look", version: "1.0.0", title: "Neon" };
    expect(
      registryManifest.safeParse({
        name: "acme",
        items: [{ ...base, tokens: { "--card-bg": "var(--muted)" } }],
      }).success,
    ).toBe(true);
    const missing = registryManifest.safeParse({ name: "acme", items: [base] });
    expect(missing.success).toBe(false);
    expect(missing.error?.issues[0]?.message).toBe(
      'A look needs tokens, such as { "--button-radius": "var(--radius-pill)" }.',
    );
  });
});
