import { isKolamError } from "@kolamui/registry";
import { kolamJson } from "@kolamui/schema";
import { describe, expect, it } from "vitest";
import { previewThemes, themeItemCss } from "../author/preview";
import { parsePort } from "./dev";

describe("US-CLI-17", () => {
  it("serves the preview on port 4400 unless --port names another", () => {
    expect(parsePort(undefined, 4400)).toBe(4400);
    expect(parsePort("4410", 4400)).toBe(4410);
    try {
      parsePort("nope", 4400);
      expect.unreachable();
    } catch (error) {
      expect(isKolamError(error) && error.code).toBe("E_VALIDATION");
    }
  });

  it("offers the free built-in themes, then the registry's theme items, scoped by data-theme", () => {
    const themes = previewThemes({
      name: "acme",
      items: [
        {
          name: "acme-theme",
          kind: "theme",
          version: "0.1.0",
          title: "Acme theme",
          tokens: { light: { accent: "#0F766E" } },
        },
      ],
    });
    expect(themes.at(-1)).toEqual({ id: "acme-theme", title: "Acme theme" });
    expect(themes.map((theme) => theme.id)).toContain("kolam");
    expect(themes.map((theme) => theme.id)).not.toContain("midnight");
    expect(
      themeItemCss("acme-theme", { light: { accent: "#0F766E" }, dark: { "--accent": "#2DD4BF" } }),
    ).toBe(
      [
        '[data-theme="acme-theme"] {',
        "  --accent: #0F766E;",
        "}",
        '[data-theme="acme-theme"][data-mode="dark"],',
        '[data-theme="acme-theme"] [data-mode="dark"] {',
        "  --accent: #2DD4BF;",
        "}",
        "",
      ].join("\n"),
    );
    expect(kolamJson.parse({ tailwind: { css: "a.css" } }).theme).toBe("kolam");
  });
});
