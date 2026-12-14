// @vitest-environment jsdom
import { curatedFonts, fontPairings } from "@kolamui/tokens";
import families from "@kolamui/tokens/google-fonts.json";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import {
  defaultGoogleFilter,
  filterGoogleFamilies,
  type GoogleFamily,
  googlePackage,
  googleStylesheetUrl,
} from "@/lib/google-fonts";
import {
  applyCommands,
  curatedTypeFont,
  fontMeta,
  googleTypeFont,
  pairingPicks,
  pickPackages,
} from "@/lib/type-page";
import { GoogleRow } from "./google-browser";

const list = families as GoogleFamily[];
const fonts = curatedFonts.map(curatedTypeFont);
const kolam = pairingPicks(fontPairings[0] as (typeof fontPairings)[number], fonts);
if (!kolam) throw new Error("Kolam pairing");

const family = (name: string) => {
  const found = list.find((item) => item.family === name);
  if (!found) throw new Error(name);
  return found;
};

afterEach(cleanup);

describe("US-TOK-25 browse all Google Fonts on the Type page", () => {
  it("records every Google family with its category, scripts and Fontsource package", () => {
    expect(list.length).toBeGreaterThan(1500);
    expect(family("Rajdhani")).toMatchObject({
      category: "Sans",
      scripts: ["Devanagari", "Latin"],
      fontsource: "rajdhani",
    });
    expect(googlePackage(family("Rajdhani"))).toBe("@fontsource/rajdhani");
    expect(googlePackage(family("Inter"))).toBe("@fontsource-variable/inter");
  });

  it("filters by search, category and script, and sorts by popularity, date or name", () => {
    const devanagari = filterGoogleFamilies(list, { ...defaultGoogleFilter, script: "Devanagari" });
    expect(devanagari.length).toBeGreaterThan(40);
    expect(devanagari.every((item) => item.scripts.includes("Devanagari"))).toBe(true);
    const mono = filterGoogleFamilies(list, { ...defaultGoogleFilter, category: "Mono" });
    expect(mono.every((item) => item.category === "Mono")).toBe(true);
    expect(
      filterGoogleFamilies(list, { ...defaultGoogleFilter, query: "rajd" }).map((i) => i.family),
    ).toEqual(["Rajdhani"]);
    const newest = filterGoogleFamilies(list, { ...defaultGoogleFilter, sort: "newest" });
    expect((newest[0]?.added ?? "") >= (newest[1]?.added ?? "")).toBe(true);
    const named = filterGoogleFamilies(list, { ...defaultGoogleFilter, sort: "name" });
    expect(named.map((item) => item.family)).toEqual(
      [...named.map((item) => item.family)].sort((a, b) => a.localeCompare(b)),
    );
    // Popular keeps the recorded order, most popular first.
    expect(filterGoogleFamilies(list, defaultGoogleFilter)[0]).toBe(list[0]);
  });

  it("previews from Google's stylesheet API, limited to the sample's letters", () => {
    expect(googleStylesheetUrl("Baloo 2", "नमस्ते")).toBe(
      `https://fonts.googleapis.com/css2?family=Baloo+2&display=swap&text=${encodeURIComponent("नमस्ते")}`,
    );
  });

  it("puts a picked family's Fontsource package in the Apply commands", () => {
    const rajdhani = googleTypeFont(family("Rajdhani"));
    if (!rajdhani) throw new Error("Rajdhani");
    const picks = { ...kolam, heading: rajdhani };
    expect(applyCommands(picks).themeSet).toBe(
      "npx kolamui theme set font=rajdhani/geist/geist-mono",
    );
    expect(pickPackages(picks)[0]).toBe("@fontsource/rajdhani");
    expect(fontMeta(rajdhani)).toBe("Devanagari, Latin · picked from Google Fonts");
  });

  it("marks a family with no Fontsource package and disables its buttons", () => {
    const kripa: GoogleFamily = {
      family: "Kripa",
      category: "Sans",
      scripts: ["Devanagari", "Latin"],
      added: "2026-09-28",
    };
    expect(googleTypeFont(kripa)).toBeUndefined();
    render(
      <ul>
        <GoogleRow family={kripa} prefer="Devanagari" picks={kolam} onPick={() => undefined} />
      </ul>,
    );
    expect(screen.getByText("No Fontsource package")).toBeTruthy();
    expect(screen.getByText("Can't be installed yet")).toBeTruthy();
    for (const name of ["Heading", "Body", "Code"]) {
      expect(screen.getByRole("button", { name }).hasAttribute("disabled")).toBe(true);
    }
  });

  it("offers Heading and Body for text families, and Code only for monospace ones", () => {
    render(
      <ul>
        <GoogleRow
          family={family("Poppins")}
          prefer="Latin"
          picks={kolam}
          onPick={() => undefined}
        />
      </ul>,
    );
    expect(screen.getByRole("button", { name: "Heading" }).hasAttribute("disabled")).toBe(false);
    expect(screen.getByRole("button", { name: "Body" }).hasAttribute("disabled")).toBe(false);
    expect(screen.getByRole("button", { name: "Code" }).hasAttribute("disabled")).toBe(true);
    expect(screen.getByText("@fontsource/poppins")).toBeTruthy();
  });
});
