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
