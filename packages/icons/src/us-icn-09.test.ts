import { describe, expect, it } from "vitest";
import { avatarArt, fnv1a, generateAvatar, initialsOf, tintIndex } from "./avatar";

describe("US-ICN-09", () => {
  it("hashes seeds with 32-bit FNV-1a", () => {
    expect(fnv1a("")).toBe(0x811c9dc5);
    expect(fnv1a("a")).toBe(0xe40c292c);
    expect(fnv1a("foobar")).toBe(0xbf9cf968);
  });

  it("draws the same art for the same seed, every time", () => {
    for (const style of ["kolam", "geometric", "initials"] as const) {
      for (const shape of ["circle", "square"] as const) {
        expect(generateAvatar("Asha Kumar", { style, shape })).toBe(
          generateAvatar("Asha Kumar", { style, shape }),
        );
      }
    }
  });

  it("keeps the art of known seeds from release to release", () => {
    const seeds = ["Asha Kumar", "Meera Iyer", "Vikram Rao", "user_42"];
    expect(
      Object.fromEntries(
        seeds.map((seed) => [
          seed,
          {
            kolam: generateAvatar(seed, { style: "kolam" }),
            geometric: generateAvatar(seed, { style: "geometric", shape: "square" }),
          },
        ]),
      ),
    ).toMatchSnapshot();
  });

  it("fills the art with one of the theme's chart-1…5 colours picked by the seed", () => {
    const fills = new Set<string>();
    for (const seed of ["Ananya", "Ravi", "Meera", "Arjun", "Lakshmi", "Dev", "Priya", "Kabir"]) {
      const art = avatarArt(seed, "kolam");
      expect(art.fillIndex).toBe(fnv1a(seed) % 5);
      const svg = generateAvatar(seed);
      const fill = /<rect [^>]*fill="(var\(--chart-[1-5]\))"/.exec(svg)?.[1];
      expect(fill).toBe(`var(--chart-${art.fillIndex + 1})`);
      fills.add(fill ?? "");
    }
    expect(fills.size).toBeGreaterThan(1);
  });

  it("draws white lines on the fill for kolam and geometric art", () => {
    expect(generateAvatar("Asha Kumar")).toContain('stroke="#fff"');
    expect(generateAvatar("Asha Kumar", { style: "geometric" })).toContain('stroke="#fff"');
  });

  it("draws initials on an avatar tint for the initials style", () => {
    expect(initialsOf("Asha Kumar")).toBe("AK");
    const svg = generateAvatar("Asha Kumar", { style: "initials" });
    expect(svg).toContain(">AK</text>");
    expect(svg).toContain(`fill="var(--avatar-${tintIndex("Asha Kumar") + 1})"`);
  });

  it("uses a rounded square for shape square and a circle otherwise", () => {
    expect(generateAvatar("Asha Kumar", { shape: "square" })).toContain('rx="12"');
    expect(generateAvatar("Asha Kumar")).toContain('rx="32"');
  });

  it("escapes what goes into the SVG", () => {
    const svg = generateAvatar('<script>"', { style: "initials", initials: "<&>" });
    expect(svg).not.toContain("<script>");
    expect(svg).toContain("&lt;&amp;&gt;");
  });
});
