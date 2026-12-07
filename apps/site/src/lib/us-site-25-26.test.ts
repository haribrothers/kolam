import { describe, expect, it } from "vitest";
import {
  filterThemes,
  galleryThemes,
  modesLabel,
  previewAlt,
  showsStudioActions,
  studioThemeUrl,
  type ThemeRecord,
  themeChips,
  themeCommand,
  themeSamplesCss,
} from "./themes";
import { sampleProThemes } from "./themes-sample";

const record = (
  name: string,
  title: string,
  modes: ThemeRecord["modes"] = "light+dark",
): ThemeRecord => ({
  name,
  title,
  summary: `The ${title} theme.`,
  status: "stable",
  modes,
  tokens: {
    light: { background: "white", accent: "teal" },
    ...(modes === "light+dark" ? { dark: { background: "black", accent: "aqua" } } : {}),
  },
});

const free: ThemeRecord[] = [
  record("kolam", "Kolam"),
  record("neutral", "Neutral"),
  record("turmeric", "Turmeric"),
  record("peacock", "Peacock"),
  record("indigo", "Neel"),
  record("high-contrast", "High contrast", "light"),
];

const gallery = (shippedPhase: number, themes = free) =>
  galleryThemes({
    themes,
    index: sampleProThemes(),
    descriptions: { kolam: "Warm neutrals with a vermilion accent. The default." },
    environment: "production",
    phaseContext: { shippedPhase: shippedPhase as never },
  });
const names = (themes: { name: string }[]) => themes.map((theme) => theme.name);
const labels = (shippedPhase: number) =>
  themeChips(gallery(shippedPhase), { shippedPhase: shippedPhase as never }).map(
    (chip) => chip.label,
  );

describe("US-SITE-25 Browse and filter themes", () => {
  it("shows the six free themes before pricing is public, with no paid theme", () => {
    const themes = gallery(2);
    expect(names(themes)).toEqual([
      "Kolam",
      "Neutral",
      "Turmeric",
      "Peacock",
      "Neel",
      "High contrast",
    ]);
    expect(themes.some((theme) => theme.pro)).toBe(false);
    expect(gallery(5)).toHaveLength(6);
  });

  it("shows nine themes once pricing is public, paid ones before High contrast", () => {
    expect(names(gallery(6))).toEqual([
      "Kolam",
      "Neutral",
      "Turmeric",
      "Peacock",
      "Neel",
      "Mehendi",
      "Lotus",
      "Midnight",
      "High contrast",
    ]);
  });

  it("says each theme's modes", () => {
    expect(modesLabel("light+dark")).toBe("Light + dark");
    expect(modesLabel("dark")).toBe("Dark only");
    expect(modesLabel("light")).toBe("Light only");
    const themes = gallery(6);
    expect(themes.find((theme) => theme.id === "high-contrast")?.modes).toBe("light");
    expect(themes.find((theme) => theme.id === "midnight")?.modes).toBe("dark");
    expect(themes.find((theme) => theme.id === "peacock")?.modes).toBe("light+dark");
  });

  it("describes a theme in one line, from the built-in themes or the item itself", () => {
    const themes = gallery(6);
    expect(themes[0]?.description).toBe("Warm neutrals with a vermilion accent. The default.");
    expect(themes.find((theme) => theme.id === "neutral")?.description).toBe("The Neutral theme.");
    expect(themes.find((theme) => theme.id === "lotus")?.description).toBe(
      "Soft pink and plum for consumer apps.",
    );
  });

  it("draws free themes live and paid themes as a picture with four swatches", () => {
    const themes = gallery(6);
    for (const theme of themes.filter((item) => !item.pro)) {
      expect(theme.sample).toEqual({ kind: "live" });
    }
    for (const theme of themes.filter((item) => item.pro)) {
      expect(theme.sample.kind).toBe("image");
      if (theme.sample.kind !== "image") continue;
      expect(theme.sample.swatches).toHaveLength(4);
      expect(theme.sample.thumbnail.length).toBeGreaterThan(0);
    }
    expect(previewAlt("Mehendi")).toBe("Mehendi theme preview");
  });

  it("sends no paid theme's tokens to the browser", () => {
    // The sample CSS is built from the free records only, and a paid card carries a picture.
    const css = themeSamplesCss(free);
    for (const id of ["mehendi", "lotus", "midnight"]) expect(css).not.toContain(id);
    const paid = gallery(6).filter((theme) => theme.pro);
    expect(JSON.stringify(paid)).not.toMatch(/"tokens"|--[a-z]/);
  });

  it("leaves out a paid theme that has no picture rather than drawing it live", () => {
    const [first] = sampleProThemes();
    const themes = galleryThemes({
      themes: free,
      index: first ? [{ ...first, meta: {} }] : [],
      environment: "production",
      phaseContext: { shippedPhase: 6 },
    });
    expect(themes).toHaveLength(6);
  });

  it("filters by chip: Pro, Free and Dark", () => {
    const themes = gallery(6);
    expect(names(filterThemes(themes, "pro"))).toEqual(["Mehendi", "Lotus", "Midnight"]);
    expect(names(filterThemes(themes, "free"))).toEqual([
      "Kolam",
      "Neutral",
      "Turmeric",
      "Peacock",
      "Neel",
      "High contrast",
    ]);
    expect(names(filterThemes(themes, "dark"))).toEqual(["Midnight"]);
    expect(filterThemes(themes, "all")).toHaveLength(9);
    expect(filterThemes(themes, "community")).toEqual([]);
  });

  it("hides the Pro chip until pricing is public and any chip that would list nothing", () => {
    expect(labels(2)).toEqual(["All", "Free"]);
    expect(labels(5)).toEqual(["All", "Free"]);
    expect(labels(6)).toEqual(["All", "Free", "Pro", "Dark"]);
  });

  it("hides Community until the marketplace is public, then lists marketplace themes", () => {
    expect(labels(10)).not.toContain("Community");
    // Shipped, but with no marketplace theme the chip would list nothing.
    expect(labels(11)).not.toContain("Community");
    const [first] = sampleProThemes();
    const community = first
      ? [
          {
            ...first,
            name: "monsoon",
            title: "Monsoon",
            pro: false,
            meta: { ...first.meta, community: true },
          },
        ]
      : [];
    const withCommunity = (shippedPhase: number) => {
      const context = { shippedPhase: shippedPhase as never };
      const themes = galleryThemes({
        themes: free,
        index: community,
        environment: "production",
        phaseContext: context,
      });
      return { themes, chips: themeChips(themes, context).map((chip) => chip.label) };
    };
    expect(withCommunity(10).themes).toHaveLength(6);
    expect(withCommunity(11).chips).toEqual(["All", "Free", "Community"]);
    expect(names(filterThemes(withCommunity(11).themes, "community"))).toEqual(["Monsoon"]);
  });

  it("scopes each free theme's values to its own sample, dark when the page is dark", () => {
    const css = themeSamplesCss(free);
    expect(css).toContain(
      '[data-theme-sample="peacock"]{color-scheme:light;--background:white;--accent:teal;}',
    );
    expect(css).toContain(
      '[data-mode="dark"] [data-theme-sample="peacock"]{color-scheme:dark;--background:black;--accent:aqua;}',
    );
    expect(css).toContain(
      '@media (prefers-color-scheme:dark){:root:not([data-mode="light"]) [data-theme-sample="peacock"]{',
    );
    // High contrast is light only: nothing turns it dark.
    expect(css.match(/\[data-theme-sample="high-contrast"\]/g)).toHaveLength(1);
  });

  it("keeps a dark-only theme dark and drops values that could leave the rule", () => {
    const css = themeSamplesCss([
      {
        ...record("night", "Night", "dark"),
        tokens: { dark: { background: "black", bad: "red;} body{display:none" } },
      },
    ]);
    expect(css).toBe('[data-theme-sample="night"]{color-scheme:dark;--background:black;}');
  });
});

describe("US-SITE-26 Copy a theme command or open it in Studio", () => {
  it("shows each theme's command by its registry id", () => {
    expect(themeCommand("peacock")).toBe("npx kolamui theme add peacock");
    const neel = gallery(2).find((theme) => theme.name === "Neel");
    expect(themeCommand(neel?.id ?? "")).toBe("npx kolamui theme add indigo");
    expect(themeCommand("high-contrast")).toBe("npx kolamui theme add high-contrast");
  });

  it("hides the Studio buttons until Studio ships", () => {
    expect(showsStudioActions({ shippedPhase: 2 })).toBe(false);
    expect(showsStudioActions({ shippedPhase: 4 })).toBe(false);
    expect(showsStudioActions({ shippedPhase: 5 })).toBe(true);
  });

  it("opens Studio with the card's theme, or with a new theme", () => {
    expect(studioThemeUrl("indigo")).toBe("/studio?theme=indigo");
    expect(studioThemeUrl()).toBe("/studio?theme=new");
  });
});
