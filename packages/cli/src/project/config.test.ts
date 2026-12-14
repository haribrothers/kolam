import { describe, expect, it } from "vitest";
import { parseConfig } from "./config";

const fields = (raw: unknown) => {
  try {
    parseConfig(raw);
    return [];
  } catch (error) {
    return (error as { fields: { path: string; message: string }[] }).fields;
  }
};

describe("kolam.json validation", () => {
  it("fills every other key from its default when only tailwind.css is set", () => {
    expect(parseConfig({ tailwind: { css: "app/globals.css" } })).toMatchObject({
      style: "flat",
      primitives: "base-ui",
      density: "default",
      radius: "md",
      theme: "kolam",
      motion: { reducedMotion: "user", scheme: "standard" },
      registries: {},
      allowPreview: true,
    });
  });

  it("names tailwind.css as the only required key", () => {
    expect(fields({})).toEqual([{ path: "tailwind", message: "tailwind is required" }]);
    expect(fields({ tailwind: {} })).toEqual([
      { path: "tailwind.css", message: "tailwind.css is required" },
    ]);
  });

  it("lists the allowed values for an unknown one", () => {
    expect(fields({ tailwind: { css: "a.css" }, style: "raised" })).toEqual([
      { path: "style", message: 'style must be "flat" | "inset"' },
    ]);
  });

  it("explains ai and lists the six tool ids", () => {
    const expected = [
      {
        path: "ai",
        message:
          'ai must be false or { "tools": [...] } with "claude-code", "cursor", "vscode", "windsurf", "zed", "other"',
      },
    ];
    expect(fields({ tailwind: { css: "a.css" }, ai: true })).toEqual(expected);
    expect(fields({ tailwind: { css: "a.css" }, ai: { tools: ["emacs"] } })).toEqual(expected);
  });

  it("needs an index URL for a registry template with {version}", () => {
    const result = fields({
      tailwind: { css: "a.css" },
      registries: { "@acme": "https://acme.dev/r/{name}/{version}.json" },
    });
    expect(result[0]?.path).toBe("registries.@acme");
  });

  it("accepts a local theme", () => {
    expect(parseConfig({ tailwind: { css: "a.css" }, theme: "local:brand" }).theme).toBe(
      "local:brand",
    );
  });
});
