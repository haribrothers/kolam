import { curatedFonts, fontPairings } from "@kolamui/tokens";
import { describe, expect, it } from "vitest";
import { themeFromQuery } from "./themes";
import { curatedTypeFont, naturalRole, readTypeQuery } from "./type-page";

const fonts = curatedFonts.map(curatedTypeFont);
const font = (id: string) => {
  const found = fonts.find((item) => item.id === id);
  if (!found) throw new Error(`No curated font ${id}`);
  return found;
};

describe("US-SITE-39 Open a theme, look, font or icon from a link", () => {
  it("reads the theme an address names, and names one it can't find", () => {
    const themes = [{ id: "kolam" }, { id: "peacock" }];
    expect(themeFromQuery("?theme=peacock", themes)).toEqual({ id: "peacock" });
    expect(themeFromQuery("?filter=dark&theme=peacock", themes)).toEqual({ id: "peacock" });
    expect(themeFromQuery("?theme=zebra", themes)).toEqual({ unknown: "zebra" });
    expect(themeFromQuery("", themes)).toEqual({});
  });

  it("puts one font from ?font= in its natural role, over Kolam's pairing", () => {
    expect(naturalRole(font("jetbrains-mono"))).toBe("code");
    expect(naturalRole(font("fraunces"))).toBe("heading");
    expect(naturalRole(font("inter"))).toBe("body");

    const inter = readTypeQuery("?font=inter", fonts, fontPairings);
    expect(inter.unknown).toEqual([]);
    expect(inter.picks.body.id).toBe("inter");
    expect(inter.picks.heading.id).toBe("geist");
    expect(inter.picks.code.id).toBe("geist-mono");
    expect(readTypeQuery("?font=fraunces", fonts, fontPairings).picks.heading.id).toBe("fraunces");
    expect(readTypeQuery("?font=jetbrains-mono", fonts, fontPairings).picks.code.id).toBe(
      "jetbrains-mono",
    );
  });

  it("names a single font or a pairing it can't find and keeps Kolam's pairing", () => {
    const read = readTypeQuery("?font=comic-sans", fonts, fontPairings);
    expect(read.unknown).toEqual(["comic-sans"]);
    expect(read.picks.heading.id).toBe("geist");
    expect(readTypeQuery("?pairing=editorial", fonts, fontPairings).picks.heading.id).toBe(
      "fraunces",
    );
  });
});
