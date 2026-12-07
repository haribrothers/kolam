import { describe, expect, it } from "vitest";
import { mergeViewSample } from "./sample";

describe("the merge view sample for documentation", () => {
  it("shows a conflict in the variants and the sizes merged from the registry", () => {
    const screen = mergeViewSample();
    expect(screen).toMatch(/^kolam merge components\/ui\/button\.tsx · 1\.3\.0 → 1\.4\.0/);
    expect(screen).toContain("0 of 1 conflicts resolved");
    expect(screen).toContain("Variants  [Conflict]");
    expect(screen).toContain("3 FILES · 1 NEEDS YOU");
  });
});
