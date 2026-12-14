import { curatedFonts, fontPairings, tokens } from "@kolamui/tokens";
import { describe, expect, it } from "vitest";
import {
  applyCommands,
  curatedTypeFont,
  fontMeta,
  fontsForRole,
  indicLineHeight,
  type Locks,
  namedPairing,
  type Picks,
  pairingPicks,
  pickPackages,
  readTypeQuery,
  roles,
  scaleRows,
  shuffleNotice,
  shufflePicks,
  writeTypeQuery,
} from "./type-page";

const fonts = curatedFonts.map(curatedTypeFont);
const pairing = (id: string) => {
  const found = fontPairings.find((item) => item.id === id);
  const picks = found && pairingPicks(found, fonts);
  if (!picks) throw new Error(id);
  return picks;
};
const font = (id: string) => {
  const found = fonts.find((item) => item.id === id);
  if (!found) throw new Error(id);
  return found;
};
const kolam = pairing("kolam");
const noLocks: Locks = { heading: false, body: false, code: false };

/** A fixed sequence of random numbers, repeated. */
const sequence = (...values: number[]) => {
  let index = 0;
  return () => values[index++ % values.length] as number;
};

describe("US-TOK-23 pick or shuffle a font pairing on the Type page", () => {
  it("offers the 12 named pairings with Kolam (Geist / Geist / Geist Mono) first", () => {
    expect(fontPairings.map((item) => item.name)).toEqual([
      "Kolam",
      "Editorial",
      "Plex",
      "Source",
      "Gazette",
      "Newsroom",
      "Grotesk",
      "Product",
      "Reader",
      "Friendly",
      "Devanagari",
      "Tamil",
    ]);
    expect(roles.map((role) => kolam[role].family)).toEqual(["Geist", "Geist", "Geist Mono"]);
  });

  it("lists the curated fonts that suit each role, with their scripts and Variable or weights", () => {
    expect(fonts).toHaveLength(40);
    expect(fontsForRole(fonts, "code").map((item) => item.id)).toEqual([
      "geist-mono",
      "jetbrains-mono",
      "ibm-plex-mono",
      "fira-code",
      "source-code-pro",
      "dm-mono",
      "space-mono",
    ]);
    expect(fontsForRole(fonts, "heading")).toHaveLength(33);
    // Instrument Serif is a display face: a heading only.
    expect(fontsForRole(fonts, "body").map((item) => item.id)).not.toContain("instrument-serif");
    expect(fontsForRole(fonts, "heading").map((item) => item.id)).toContain("instrument-serif");
    expect(fontMeta(font("inter"))).toBe("Latin +2 · Variable");
    expect(fontMeta(font("mukta"))).toBe("Latin, Devanagari · 4 weights");
    expect(fontMeta(font("instrument-serif"))).toBe("Latin · 1 weight");
  });

  it("names the pairing the picks make, if any", () => {
    expect(namedPairing(pairing("editorial"), fontPairings)?.name).toBe("Editorial");
    expect(namedPairing({ ...kolam, code: font("fira-code") }, fontPairings)).toBeUndefined();
  });

  it("changes only the unlocked roles on Shuffle, each to a different font that suits it", () => {
    for (let run = 0; run < 50; run += 1) {
      const locks: Locks = { heading: false, body: true, code: false };
      const next = shufflePicks(kolam, locks, fonts, fontPairings, "en");
      expect(next.body).toBe(kolam.body);
      expect(next.heading.id).not.toBe(kolam.heading.id);
      expect(next.code.id).not.toBe(kolam.code.id);
      expect(next.code.category).toBe("Mono");
      expect(next.heading.category).not.toBe("Mono");
      expect(next.heading.indic).toBeFalsy();
    }
  });

  it("lands on a named pairing half the time when nothing is locked", () => {
    const next = shufflePicks(kolam, noLocks, fonts, fontPairings, "en", sequence(0.1, 0));
    expect(namedPairing(next, fontPairings)).toBeDefined();
    expect(namedPairing(next, fontPairings)?.id).not.toBe("kolam");
  });

  it("shuffles among fonts that cover Devanagari or Tamil for those samples", () => {
    for (let run = 0; run < 30; run += 1) {
      const hindi = shufflePicks(kolam, noLocks, fonts, fontPairings, "hi");
      expect(hindi.heading.scripts).toContain("Devanagari");
      expect(hindi.body.scripts).toContain("Devanagari");
      const tamil = shufflePicks(kolam, noLocks, fonts, fontPairings, "ta");
      expect(tamil.body.scripts).toContain("Tamil");
    }
  });

  it("says what Shuffle picked, the pairing that makes, and what stayed locked", () => {
    const editorial = pairing("editorial");
    expect(
      shuffleNotice(
        editorial,
        { heading: false, body: true, code: false },
        namedPairing(editorial, fontPairings),
      ),
    ).toBe(
      "Shuffled to Fraunces, Inter and JetBrains Mono: that's the Editorial pairing. Body was locked.",
    );
    expect(shuffleNotice(editorial, { heading: true, body: true, code: false })).toBe(
      "Shuffled to Fraunces, Inter and JetBrains Mono. Heading and body were locked.",
    );
    expect(shuffleNotice(editorial, noLocks)).toBe(
      "Shuffled to Fraunces, Inter and JetBrains Mono.",
    );
  });

  it("gives the Apply commands and the packages they install", () => {
    const editorial = pairing("editorial");
    expect(applyCommands(editorial)).toEqual({
      themeSet: "npx kolamui theme set font=fraunces/inter/jetbrains-mono",
      init: "npx kolamui init --font fraunces/inter/jetbrains-mono",
    });
    expect(pickPackages(editorial)).toEqual([
      "@fontsource-variable/fraunces",
      "@fontsource-variable/inter",
      "@fontsource-variable/jetbrains-mono",
    ]);
    expect(pickPackages(kolam)).toEqual([
      "@fontsource-variable/geist",
      "@fontsource-variable/geist-mono",
    ]);
    expect(pickPackages(pairing("plex"))).toEqual([
      "@fontsource/ibm-plex-serif",
      "@fontsource-variable/ibm-plex-sans",
      "@fontsource/ibm-plex-mono",
    ]);
  });

  it("records the picks, pairing, sample and mode in the address, and restores them", () => {
    const settings = { picks: pairing("editorial"), sample: "hi" as const, mode: "dark" as const };
    const query = writeTypeQuery(settings, fontPairings);
    expect(query).toBe("?pairing=editorial&sample=hi&mode=dark");
    const { unknown, ...read } = readTypeQuery(query, fonts, fontPairings);
    expect(unknown).toEqual([]);
    expect(read).toEqual(settings);

    const custom: Picks = { ...kolam, heading: font("fraunces") };
    const customQuery = writeTypeQuery(
      { picks: custom, sample: "en", mode: "light" },
      fontPairings,
    );
    expect(customQuery).toBe("?font=fraunces/geist/geist-mono");
    expect(readTypeQuery(customQuery, fonts, fontPairings).picks).toEqual(custom);

    expect(
      writeTypeQuery({ picks: kolam, sample: "en", mode: "light" }, fontPairings, "?x=1"),
    ).toBe("?x=1");
  });

  it("falls back to Kolam's pairing for a font it doesn't know, and names it", () => {
    const read = readTypeQuery("?font=comic-sans/inter/geist-mono", fonts, fontPairings);
    expect(read.picks).toEqual(kolam);
    expect(read.unknown).toEqual(["comic-sans"]);
    // A font in the wrong role counts as unknown there.
    expect(readTypeQuery("?font=geist-mono/geist/geist", fonts, fontPairings).unknown).toEqual([
      "geist-mono",
      "geist",
    ]);
    expect(readTypeQuery("?pairing=nope", fonts, fontPairings).unknown).toEqual(["nope"]);
  });
});

describe("US-TOK-24 the type scale", () => {
  it("lists the 14 type tokens from .display-xl to .code with their role", () => {
    const rows = scaleRows(tokens.type);
    expect(rows.map((row) => row.name)).toEqual([
      "display-xl",
      "display",
      "h1",
      "h2",
      "h3",
      "h4",
      "lead",
      "body",
      "ui",
      "ui-strong",
      "small",
      "caption",
      "overline",
      "code",
    ]);
    expect(rows.slice(0, 6).every((row) => row.role === "heading")).toBe(true);
    expect(rows.slice(6, 13).every((row) => row.role === "body")).toBe(true);
    expect(rows.at(-1)?.role).toBe("code");
  });

  it("opens Devanagari and Tamil line height to at least 1.4", () => {
    expect(indicLineHeight({ fontSize: "60px", lineHeight: 1.04 })).toBe(1.4);
    expect(indicLineHeight({ fontSize: "15px", lineHeight: 1.6 })).toBe(1.6);
    expect(indicLineHeight({ fontSize: "12px", lineHeight: "16px" })).toBe(1.4);
  });
});
