import { checkSeeThrough, tokens, withSeeThroughContrast } from "@kolamui/tokens";
import { describe, expect, it } from "vitest";
import { lookCards, lookTokensData } from "./looks-docs";
import {
  blockWithChanges,
  changedSliderTokens,
  looksShowcaseData,
  lowestPassingTint,
  panelGroups,
  showcaseLookIds,
  sliderTokens,
} from "./looks-showcase";
import { queryDefaults, readQuery, writeQuery } from "./looks-url";
import { cssValueLines } from "./token-reference";

const data = looksShowcaseData(tokens);
const glass = data.looks.find((look) => look.id === "glass");
if (!glass) throw new Error("no glass look");

describe("US-TOK-22 looks showcase data", () => {
  it("offers the five looks in order, each with its tokens grouped and counted", () => {
    expect(data.looks.map((look) => look.id)).toEqual([...showcaseLookIds]);
    for (const look of data.looks) {
      const listed = look.groups.flatMap((group) => group.tokens);
      expect(listed).toHaveLength(look.count);
    }
  });

  it("reads the slider defaults from the Glass look", () => {
    expect(data.sliders).toEqual({
      frostBlur: 28,
      tint: 66,
      refraction: 48,
      liquidBlur: 3,
      highlightSize: 180,
      highlightIntensity: 20,
    });
  });

  it("lists only the sliders that moved, as the tokens they write", () => {
    expect(changedSliderTokens(data.sliders, data.sliders)).toEqual({});
    expect(
      changedSliderTokens({ ...data.sliders, frostBlur: 12, highlightIntensity: 35 }, data.sliders),
    ).toEqual({
      "--overlay-filter": "blur(12px) saturate(180%)",
      "--specular-intensity": "35%",
    });
  });

  it("copies the look block with slider changes, adding tokens the look doesn't set", () => {
    const copied = blockWithChanges(glass.block, {
      "--glass-refraction": "60",
      "--specular-size": "240px",
    });
    expect(copied).toContain("  --glass-refraction: 60;");
    expect(copied).not.toContain("--glass-refraction: 48;");
    expect(copied).toContain("  --specular-size: 240px;");
    expect(copied.startsWith("/* kolam:look glass */")).toBe(true);
    expect(copied.trimEnd().endsWith("/* kolam:look end */")).toBe(true);
    expect(blockWithChanges(glass.block, {})).toBe(glass.block);
  });

  it("gives each look's groups the token reference's rows: dark values, HC resets and what each is for", () => {
    expect(glass.tables.map((group) => group.title)).toEqual([
      "Page",
      "Chrome",
      "Floating controls",
      "Overlays",
      "Cards",
      "Fields",
      "Buttons",
      "Tabs",
      "Effects",
    ]);
    const rows = glass.tables.flatMap((group) => group.rows);
    expect(rows).toHaveLength(glass.count);
    const chromeAlpha = rows.find((row) => row.token === "--chrome-alpha");
    expect(chromeAlpha).toMatchObject({
      light: "55%",
      dark: "58%",
      solid: true,
      contrast: "initial",
    });
    expect(chromeAlpha?.usedFor).not.toBe("");
    const cardBg = rows.find((row) => row.token === "--card-bg");
    expect(cardBg).toMatchObject({ swatch: true, solid: true });
    expect(cardBg?.usedFor).toMatch(/^Card\. Falls back to /);
    // Shape tokens never turn solid.
    expect(rows.find((row) => row.token === "--card-radius")?.solid).toBeUndefined();
    for (const row of rows) expect(row.usedFor, row.token).not.toBe("");
  });

  it("marks slider changes and adds the highlight size and the photo hint to Glass's panel", () => {
    const groups = panelGroups(glass, {
      changed: { "--overlay-bg": "color-mix(in oklab, var(--popover) 70%, transparent)" },
      highlightSize: 200,
      highlightMoved: true,
      hint: "dark",
    });
    const rows = groups.flatMap((group) => group.rows);
    expect(rows.find((row) => row.token === "--overlay-bg")).toMatchObject({
      value: "color-mix(in oklab, var(--popover) 70%, transparent)",
      changed: true,
    });
    expect(rows.find((row) => row.token === "--specular-size")).toMatchObject({
      value: "200px",
      changed: true,
    });
    const photo = groups.at(-1);
    expect(photo?.title).toBe('Photo · data-backdrop="dark"');
    // It starts collapsed, like the colour groups that are rarely changed.
    expect(photo).toMatchObject({ collapsed: true, note: "set by the photo's hint" });
    expect(groups.slice(0, -1).every((group) => !group.collapsed)).toBe(true);
    expect(photo?.rows.find((row) => row.token === "--float-bg")?.value).toBe("rgb(0 0 0 / 0.34)");
    // Other looks keep just their own groups.
    const brutal = data.looks.find((look) => look.id === "brutal");
    if (!brutal) throw new Error("no brutal look");
    const plain = { changed: {}, highlightSize: 180, highlightMoved: false, hint: "dark" };
    expect(panelGroups(brutal, plain)).toEqual(brutal.tables);
  });
});

describe("US-TOK-22 looks showcase URL", () => {
  const fields = {
    look: { key: "look", values: ["glass", "flat", "brutal"] },
    mode: { key: "mode", values: ["light", "dark"] },
  } as const;

  it("restores the settings a query names and falls back to defaults", () => {
    expect(readQuery("?look=brutal&mode=dark", fields)).toEqual({ look: "brutal", mode: "dark" });
    expect(readQuery("", fields)).toEqual(queryDefaults(fields));
    expect(readQuery("?look=neon&mode=", fields)).toEqual({ look: "glass", mode: "light" });
  });

  it("writes only the settings that differ from their defaults, keeping other keys", () => {
    expect(writeQuery({ look: "glass", mode: "light" }, fields)).toBe("");
    expect(writeQuery({ look: "flat", mode: "dark" }, fields)).toBe("?look=flat&mode=dark");
    expect(writeQuery({ look: "glass", mode: "dark" }, fields, "?ref=x&look=flat")).toBe(
      "?ref=x&mode=dark",
    );
  });
});

describe("US-TOK-22 Looks docs page", () => {
  it("lists the five looks from the look data, each linking to the Looks page on it", () => {
    const cards = lookCards(tokens);
    expect(cards.map((card) => card.href)).toEqual(
      showcaseLookIds.map((id) => `/looks?look=${id}`),
    );
    for (const card of cards) {
      const look = tokens.looks.items.find((item) => item.id === card.id);
      expect(card.summary).toBe(look?.summary);
      expect(card.suits).not.toBe("");
    }
    expect(cards.find((card) => card.id === "enterprise")?.chips).toEqual([
      "radius none",
      "productive motion",
    ]);
    expect(cards.find((card) => card.id === "glass")?.chips).toEqual([
      "expressive motion",
      "moving highlight",
    ]);
  });

  it("notes how many tokens each look sets and how many turn solid", () => {
    const looks = lookTokensData(tokens);
    const glassTokens = looks.find((look) => look.id === "glass");
    expect(glassTokens?.note).toMatch(/^Glass sets 29 tokens\./);
    expect(glassTokens?.solidNote).toBe(
      "With reduced transparency or high contrast, 21 of these reset to initial, so surfaces turn solid.",
    );
    const flat = looks.find((look) => look.id === "flat");
    expect(flat?.note).toBe("Flat sets no tokens: every component keeps its own defaults.");
    expect(flat?.groups).toEqual([]);
  });
});

describe("US-TOK-22 long token values", () => {
  it("keeps a short value on one line", () => {
    expect(cssValueLines("blur(28px) saturate(1.6)")).toEqual(["blur(28px) saturate(1.6)"]);
  });

  it("shows a gradient stack one layer per line, a long layer's arguments indented", () => {
    const value =
      "radial-gradient(at 12% 18%, color-mix(in oklab, var(--chart-1) 50%, transparent) 0, transparent 45%), var(--background)";
    expect(cssValueLines(value)).toEqual([
      "radial-gradient(at 12% 18%,",
      "  color-mix(in oklab, var(--chart-1) 50%, transparent) 0,",
      "  transparent 45%),",
      "var(--background)",
    ]);
  });

  it("breaks the Glass backdrop without splitting a word", () => {
    const glass = tokens.looks.items.find((item) => item.id === "glass");
    const backdrop = glass?.tokens["--look-backdrop"];
    if (typeof backdrop !== "string") throw new Error("no Glass backdrop");
    const lines = cssValueLines(backdrop);
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.join(" ").replace(/\s+/g, " ")).toBe(backdrop.replace(/\s+/g, " "));
    for (const line of lines) expect(line.trim().length).toBeLessThanOrEqual(64);
  });
});

describe("US-TOK-22 Tint minimum", () => {
  it("is the lowest Tint whose overlay text keeps 4.5:1, at or below the default", () => {
    const look = tokens.looks.items.find((item) => item.id === "glass");
    if (!look) throw new Error("no Glass look");
    const resolved = withSeeThroughContrast(look);
    const minimum = lowestPassingTint(resolved);
    expect(data.tintMinimum).toBe(minimum);
    expect(minimum).toBeLessThanOrEqual(data.sliders.tint);
    const at = (tint: number) =>
      checkSeeThrough({
        ...resolved,
        tokens: { ...resolved.tokens, "--overlay-bg": sliderTokens.tint.css(tint) },
      }).filter((problem) => problem.token === "--overlay-bg" && !problem.hint);
    expect(at(minimum)).toEqual([]);
    expect(at(minimum - 1).length).toBeGreaterThan(0);
  });
});
