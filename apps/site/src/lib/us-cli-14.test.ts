import { shippedPhase } from "@internal/config/flags";
import { kolamJson } from "@kolamui/schema";
import reference from "kolamui/reference.json" with { type: "json" };
import { describe, expect, it } from "vitest";
import { exampleLines, kolamJsonOptions, optionNotes, schemaOptions } from "./kolam-json-doc";

const defaultAiTools = reference.initPrompts.find((step) => step.key === "ai")?.initial as string[];

describe("US-CLI-14", () => {
  it("shows a 26-line example the schema accepts, with kolam and ai and without tsx", () => {
    const lines = exampleLines("1.0.0", defaultAiTools);
    expect(lines).toHaveLength(26);
    const text = lines.map((line) => line.text).join("\n");
    const parsed = kolamJson.parse(JSON.parse(text));
    expect(parsed.kolam).toBe("1.0.0");
    expect(parsed.ai).toEqual({ tools: defaultAiTools });
    expect(text).not.toContain("tsx");
    expect(lines[3]).toEqual({ text: '  "style": "flat",', key: "style" });
  });

  it("builds every row from the schema, so a key can't be missing or stale", () => {
    const rows = kolamJsonOptions({ defaultAiTools });
    const keys = rows.map((row) => row.key);
    expect(keys).toEqual(
      schemaOptions()
        .map((option) => option.key)
        .filter((key) => (optionNotes[key]?.phase ?? 0) <= shippedPhase),
    );
    // Every key line of the example opens a row of the table.
    for (const line of exampleLines("1.0.0", defaultAiTools)) {
      if (line.key) expect(keys).toContain(line.key);
    }
  });

  it("describes style with its type, default, flag, users, snippet and link", () => {
    const style = kolamJsonOptions({ defaultAiTools }).find((row) => row.key === "style");
    expect(style).toMatchObject({
      type: '"flat" | "inset"',
      default: '"flat"',
      flag: "--layout",
      usedBy: "CLI, Studio",
      snippet: '"style": "inset"',
      link: { label: "Layout tokens" },
    });
  });

  it("matches only tailwind.css and tailwind.prefix for tailwind, with no baseColor", () => {
    const keys = kolamJsonOptions({ defaultAiTools }).map((row) => row.key);
    expect(keys.filter((key) => key.toLowerCase().includes("tailwind"))).toEqual([
      "tailwind.css",
      "tailwind.prefix",
    ]);
    expect(keys.some((key) => key.includes("baseColor"))).toBe(false);
  });

  it("lists every icon pack the schema accepts", () => {
    const icons = kolamJsonOptions({ defaultAiTools }).find((row) => row.key === "iconLibrary");
    expect(icons?.type).toBe(
      '"lucide" | "phosphor" | "tabler" | "heroicons" | "remix" | "hugeicons" | "custom"',
    );
  });

  it("fails when the schema gains a key the page has no note for", () => {
    const saved = optionNotes.allowPreview;
    const notes = optionNotes as Record<string, unknown>;
    delete notes.allowPreview;
    try {
      expect(() => kolamJsonOptions({ defaultAiTools })).toThrow(/no note for allowPreview/);
    } finally {
      notes.allowPreview = saved;
    }
  });
});
