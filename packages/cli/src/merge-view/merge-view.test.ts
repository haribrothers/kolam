import { threeWayMerge } from "@kolamui/registry";
import type { RegistryItem } from "@kolamui/schema";
import { describe, expect, it } from "vitest";
import type { FilePlan, Resolved } from "../install";
import { createState, press } from "./model";
import { plainPaint, renderMergeView } from "./render";

const lines = (...l: string[]) => `${l.join("\n")}\n`;
const entry = (name: string): Resolved => ({
  source: { id: name, name, registry: "kolam", config: { baseUrl: "", headers: {} } },
  item: { name, version: "1.4.0" } as RegistryItem,
  requested: true,
});

function run(): FilePlan[] {
  const base = lines("a", "variant", "b", "c", "size", "d", "e", "radius", "f");
  const yours = lines("a", "variant MINE", "b", "c", "size", "d", "e", "radius MINE", "f");
  const theirs = lines(
    "a",
    "variant THEIRS",
    "b",
    "c",
    "size TOKEN",
    "d",
    "e",
    "radius THEIRS",
    "f",
  );
  const sections = [
    { label: "Variants", from: 2, to: 2 },
    { label: "Sizes", from: 5, to: 5 },
    { label: "Radius", from: 8, to: 8 },
  ];
  const button = entry("button");
  return [
    {
      entry: button,
      path: "components/ui/button.tsx",
      theirs: Buffer.from(theirs),
      yours: Buffer.from(yours),
      status: "conflict",
      hunks: threeWayMerge(base, yours, theirs, sections),
      choices: new Map(),
      fromVersion: "1.3.0",
    },
    {
      entry: entry("dialog"),
      path: "components/ui/dialog.tsx",
      theirs: Buffer.from(`${"x\n".repeat(142)}`),
      yours: null,
      status: "written",
      choices: new Map(),
    },
    {
      entry: entry("button-spinner"),
      path: "components/ui/button-spinner.tsx",
      theirs: Buffer.from(`${"y\n".repeat(18)}`),
      yours: null,
      status: "written",
      choices: new Map(),
    },
  ];
}

describe("the merge view", () => {
  it("shows the file, versions, counter and the run's files", () => {
    const screen = renderMergeView(createState(run()), 120, plainPaint);
    const [header] = screen.split("\n");
    expect(header).toMatch(
      /^kolam merge components\/ui\/button\.tsx · 1\.3\.0 → 1\.4\.0 +0 of 2 conflicts resolved$/,
    );
    expect(screen).toContain("3 FILES · 1 NEEDS YOU");
    expect(screen).toMatch(/button\.tsx +2 conflicts · 1 auto-merged/);
    expect(screen).toMatch(/dialog\.tsx +New · 142 lines/);
    expect(screen).toMatch(/button-spinner\.tsx +New · 18 lines/);
  });

  it("shows Yours and Registry columns with the hunk's range, label and tag", () => {
    const screen = renderMergeView(createState(run()), 120, plainPaint);
    expect(screen).toMatch(/Yours · local edits +│ Registry · 1\.4\.0/);
    expect(screen).toContain("@@ -2,1 +2,1  Variants  [Conflict]");
  });

  it("keeps conflict markers and a hint until a choice is made", () => {
    const screen = renderMergeView(createState(run()), 120, plainPaint);
    expect(screen).toContain("<<<<<<< yours");
    expect(screen).toContain(">>>>>>> registry 1.4.0");
    expect(screen).toContain("Choose Mine, Theirs or Both");
  });

  it("resolves with m, t and b and counts up", () => {
    let state = createState(run());
    state = press(state, "b");
    const screen = renderMergeView(state, 120, plainPaint);
    expect(screen).toContain("1 of 2 conflicts resolved");
    expect(screen).toMatch(/Result\nvariant MINE\nvariant THEIRS/);
  });

  it("moves between hunks with j and k, including auto hunks", () => {
    let state = createState(run());
    state = press(state, "j");
    expect(renderMergeView(state, 120, plainPaint)).toContain("Sizes  [Registry only · auto]");
    state = press(state, "k");
    expect(renderMergeView(state, 120, plainPaint)).toContain("Variants  [Conflict]");
  });

  it("applies only once every conflict has a choice, and quits on q", () => {
    let state = createState(run());
    expect(press(state, "a").done).toBeNull();
    expect(renderMergeView(state, 120, plainPaint)).toContain(
      "a Apply merge (resolve every conflict first)",
    );
    state = press(state, "m");
    state = press(press(state, "j"), "j");
    state = press(state, "t");
    expect(press(state, "a").done).toBe("apply");
    expect(press(createState(run()), "q").done).toBe("quit");
  });

  it("stacks the columns below 100 columns", () => {
    const screen = renderMergeView(createState(run()), 80, plainPaint);
    expect(screen).not.toContain("│");
    expect(screen.indexOf("Yours · local edits")).toBeLessThan(screen.indexOf("Registry · 1.4.0"));
  });
});
