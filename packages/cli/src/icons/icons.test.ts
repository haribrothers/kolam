import { iconNames } from "@kolamui/icons/data";
import { describe, expect, it } from "vitest";
import { iconNamesIn } from "./scan";
import { applyIconSettings, iconPackPackages, isIconFile, packHas, packLabel } from "./settings";
import { cleanSvg, gridProblem, iconComponentSource, iconNameFromFile, parseSvg } from "./svg";

const iconFile = [
  '"use client";',
  'import { createIcon, type IconMap } from "@kolamui/icons";',
  'import { lucide as pack } from "@kolamui/icons/lucide";',
  "const iconStyle: string | undefined = undefined;",
  "const iconMap: IconMap = {};",
  "export const Icon = createIcon({ pack, iconStyle, map: iconMap });",
  "",
].join("\n");

const aliases = { lib: "@/lib" };

describe("US-ICN-04 icon settings", () => {
  it("rewrites only the pack, style and map lines of the icon file", () => {
    const out = applyIconSettings(iconFile, {
      iconLibrary: "phosphor",
      iconStyle: "bold",
      iconMap: { sparkles: "star" },
      aliases,
    });
    expect(out).toContain('import { phosphor as pack } from "@kolamui/icons/phosphor";');
    expect(out).toContain('const iconStyle: string | undefined = "bold";');
    expect(out).toContain('const iconMap: IconMap = {"sparkles":"star"};');
    expect(out.split("\n")[0]).toBe('"use client";');
    expect(out.split("\n").at(-2)).toBe(
      "export const Icon = createIcon({ pack, iconStyle, map: iconMap });",
    );
  });

  it("points a custom pack's icon file at the folder add-pack writes", () => {
    const out = applyIconSettings(iconFile, {
      iconLibrary: "custom",
      customIconPack: { name: "brand", dir: "./brand-icons" },
      aliases,
    });
    expect(out).toContain('import { pack } from "@/lib/icons/brand";');
    expect(isIconFile(out)).toBe(true);
  });

  it("leaves every other file alone", () => {
    const other = 'import { Button } from "@/components/ui/button";\n';
    expect(isIconFile(other)).toBe(false);
    expect(applyIconSettings(other, { iconLibrary: "tabler", aliases })).toBe(other);
  });

  it("lists the packages a pack needs, with a custom pack's fallback", () => {
    expect(iconPackPackages({ iconLibrary: "lucide" })).toEqual(["@kolamui/icons"]);
    expect(iconPackPackages({ iconLibrary: "hugeicons" })).toEqual([
      "@kolamui/icons",
      "@hugeicons/react",
      "@hugeicons/core-free-icons",
    ]);
    expect(
      iconPackPackages({
        iconLibrary: "custom",
        customIconPack: { name: "brand", dir: "./b", fallback: "tabler" },
      }),
    ).toEqual(["@kolamui/icons", "@tabler/icons-react"]);
    expect(
      packLabel({ iconLibrary: "custom", customIconPack: { name: "brand", dir: "./b" } }),
    ).toBe("brand");
    expect(packLabel({ iconLibrary: "remix" })).toBe("Remix Icon");
  });

  it("knows which names a pack draws", () => {
    const names = new Set<string>(iconNames);
    expect(packHas("heroicons", "git-branch", names)).toBe(false);
    expect(packHas("heroicons", "calendar", names)).toBe(true);
    expect(packHas("lucide", "not-a-kolam-name", names)).toBe(false);
  });
});

describe("US-ICN-05 icon scan", () => {
  it("finds names from <Icon name> and from named imports", () => {
    const source = [
      'import { Icon, IconProvider, type IconProps, MapPin, ChevronDown as Down } from "@kolamui/icons";',
      'const a = <Icon name="calendar" />;',
      "const b = <Icon size=\"sm\" name={'git-branch'} />;",
    ].join("\n");
    expect([...iconNamesIn(source)].sort()).toEqual([
      "calendar",
      "chevron-down",
      "git-branch",
      "map-pin",
    ]);
  });
});

describe("US-ICN-06 SVG import", () => {
  it("names icons after their files", () => {
    expect(iconNameFromFile("Rocket Launch.svg")).toBe("rocket-launch");
    expect(iconNameFromFile("arrowUpRight.SVG")).toBe("arrow-up-right");
    expect(iconNameFromFile("__brand_mark__.svg")).toBe("brand-mark");
  });

  it("accepts only a 24 × 24 grid", () => {
    expect(gridProblem(parseSvg('<svg viewBox="0 0 24 24"></svg>'))).toBeUndefined();
    expect(gridProblem(parseSvg('<svg viewBox="0 0 32 32"></svg>'))).toBe(
      "its viewBox is 32 × 32, not 24 × 24",
    );
    expect(gridProblem(parseSvg("<svg></svg>"))).toMatch(/no viewBox/);
  });

  it("removes what could run or load, and recolours to currentColor", () => {
    const svg = parseSvg(
      '<svg viewBox="0 0 24 24" xmlns:inkscape="x"><script>alert(1)</script><foreignObject><div/></foreignObject><path d="M1 1" fill="#000" stroke="none" onload="x()"/><image href="https://x.test/a.png"/><rect style="fill:red;stroke:url(#g)"/><title>Logo</title></svg>',
    );
    const { root, removed, recoloured } = cleanSvg(svg);
    expect(recoloured).toBe(true);
    expect(removed).toEqual(
      expect.arrayContaining([
        "a script",
        "a <foreignObject>",
        "an onload handler",
        "an <image> that loads another file",
      ]),
    );
    const source = iconComponentSource("logo", "logo.svg", root);
    expect(source).not.toMatch(/script|alert|onLoad|onload|x\.test|foreignObject|<title/);
    expect(source).toContain('fill="currentColor"');
    expect(source).toContain('stroke="none"');
    expect(source).toContain('stroke: "url(#g)"');
  });
});
