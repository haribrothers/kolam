import { describe, expect, it } from "vitest";
import { findRawValues } from "./raw-values";

const kinds = (source: string) => findRawValues(source).map((f) => `${f.line}:${f.kind}:${f.text}`);

describe("findRawValues", () => {
  it("finds raw colours", () => {
    expect(
      kinds(
        [
          'const a = "bg-[#E0502A]";',
          "const b = { color: 'rgba(0,0,0,0.5)' };",
          'const c = "text-red-500 bg-white border-stone-200";',
          'const d = "oklch(0.7 0.1 30)";',
        ].join("\n"),
      ),
    ).toEqual([
      "1:colour:#E0502A",
      "2:colour:rgba(",
      "3:colour:text-red-500",
      "3:colour:bg-white",
      "3:colour:border-stone-200",
      "4:colour:oklch(",
    ]);
  });

  it("finds px radii and ms durations", () => {
    expect(
      kinds(
        [
          'const a = "rounded-[6px] rounded-tl-[4px]";',
          "const b = { borderRadius: 8 };",
          'const c = "duration-150 delay-75 duration-[250ms]";',
          'const d = { transition: "opacity 200ms" };',
        ].join("\n"),
      ),
    ).toEqual([
      "1:radius:rounded-[6px]",
      "1:radius:rounded-tl-[4px]",
      "2:radius:borderRadius: 8",
      "3:duration:duration-150",
      "3:duration:delay-75",
      "3:duration:duration-[250ms]",
      "4:duration:200ms",
    ]);
  });

  it("accepts tokens and ignores comments", () => {
    expect(
      findRawValues(
        [
          "// The accent is #E0502A in light mode; 150ms feels instant.",
          'const a = "bg-accent text-accent-foreground rounded-control duration-(--duration-fast)";',
          "/* rgba(0,0,0,0.5) */",
          'const b = "rounded-(--radius-card) shadow-overlay text-muted-foreground";',
          'const c = "https://example.com/#top";',
        ].join("\n"),
      ),
    ).toEqual([]);
  });

  it("reports the line and column", () => {
    expect(findRawValues('\n  const a = "bg-[#FFF]";')).toEqual([
      { line: 2, column: 18, kind: "colour", text: "#FFF" },
    ]);
  });
});

describe("US-TOK-13 raw border widths, shadows and backdrop filters", () => {
  const surfaces = (source: string) =>
    findRawValues(source, { surfaces: true }).map((f) => `${f.line}:${f.kind}:${f.text}`);

  it("finds them only when asked, in classes, CSS and style objects", () => {
    const source = [
      'const a = "border-2 border-s-4 border-[3px] shadow-md shadow-[0_2px_0_#000] backdrop-blur-sm";',
      'const b = "box-shadow: 0 1px 2px black; border-width: 2px; backdrop-filter: blur(8px);";',
      "const c = { boxShadow: '0 4px 8px black', borderTopWidth: 2, backdropFilter: 'blur(4px)' };",
    ].join("\n");
    const surfaceKinds = ["border", "shadow", "filter"];
    expect(findRawValues(source).filter((f) => surfaceKinds.includes(f.kind))).toEqual([]);
    expect(surfaces(source)).toEqual([
      "1:border:border-2",
      "1:border:border-s-4",
      "1:border:border-[3px]",
      "1:shadow:shadow-md",
      "1:shadow:shadow-[0_2px_0_#000]",
      "1:filter:backdrop-blur-sm",
      "2:shadow:box-shadow: 0 1px 2px black",
      "2:border:border-width: 2",
      "2:filter:backdrop-filter: blur(8px)",
      "3:shadow:boxShadow: '0 4px 8px black",
      "3:border:borderTopWidth: 2",
      "3:filter:backdropFilter: 'blur(4px)",
    ]);
  });

  it("accepts token reads, the 1 px default, zero widths and the theme's shadows", () => {
    expect(
      surfaces(
        [
          'const a = "border border-0 border-b shadow-none shadow-overlay shadow-focus-ring";',
          'const b = "border-[length:var(--border-width-control,2px)] shadow-[shadow:var(--button-shadow,0_0_#0000)]";',
          'const c = "shadow-[var(--card-shadow,0_1px_0_#000)] backdrop-filter-[var(--overlay-filter,none)]";',
          'const d = "box-shadow: var(--card-shadow); box-shadow: none; border-width: 0;";',
        ].join("\n"),
      ),
    ).toEqual([]);
  });
});
