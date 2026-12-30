import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  columns,
  evidenceProblems,
  heavyItems,
  releasedItems,
  stableItems,
} from "../checks/check-motion-release.mjs";

const read = (relative: string) =>
  readFileSync(fileURLToPath(new URL(`../../${relative}`, import.meta.url)), "utf8");
const template = read(".github/PULL_REQUEST_TEMPLATE/motion-release.md");
const table = (...rows: string[]) =>
  [
    "| Item | Safari | Firefox | Phone | Compared |",
    "| --- | --- | --- | --- | --- |",
    ...rows,
  ].join("\n");

describe("US-MOT-43 a motion item leaves internal only with its testing recorded", () => {
  const item = (name: string, status: string, family: string | undefined = "backgrounds") => ({
    name,
    status,
    kind: "component",
    ...(family ? { meta: { family } } : {}),
  });

  it("finds the motion items a pull request takes out of internal", () => {
    const before = [
      item("grain", "preview"),
      item("pattern", "internal"),
      item("beam", "internal"),
    ];
    const now = [
      item("grain", "stable"),
      item("pattern", "preview"),
      item("beam", "internal"),
      item("new-one", "preview"),
      { ...item("button", "preview"), meta: {} },
      { name: "ripple", kind: "effect", status: "preview" },
    ];
    expect(releasedItems(before, now)).toEqual(["new-one", "pattern", "ripple"]);
  });

  it("needs a row for each, with every cell saying what was tested", () => {
    const full =
      "| `pattern` | 27.1, macOS 27 | 152, macOS 27 | a phone, its system | R. Iyer, even |";
    expect(evidenceProblems(["pattern"], table(full))).toEqual([]);
    expect(evidenceProblems(["pattern", "grain"], table(full))).toEqual([
      'grain: no row in the "Motion items tested by hand" table',
    ]);
    expect(evidenceProblems(["pattern"], table("| pattern | yes | 152, macOS | | TODO |"))).toEqual(
      ["pattern: nothing recorded for Safari, Phone, Compared"],
    );
    expect(evidenceProblems(["pattern"], "")).toHaveLength(1);
    expect(evidenceProblems([], "")).toEqual([]);
  });

  const phone = (name: string, cell: string) =>
    `| ${name} | 27.3, macOS 27.3 | 152, macOS 27 | ${cell} | R. Iyer, even |`;
  const simulator = "iPhone simulator, iPhone 18 Pro, iOS 27.0";

  it("takes the iPhone simulator for a preview, except for a heavy item", () => {
    expect(evidenceProblems(["pattern"], table(phone("pattern", simulator)))).toEqual([]);
    expect(evidenceProblems(["pattern"], table(phone("pattern", "Pixel emulator")))).toEqual([
      "pattern: an emulator doesn't count as a phone",
    ]);
    expect(evidenceProblems(["fluid"], table(phone("fluid", simulator)))).toEqual([
      "fluid: is heavy, so it needs a real phone",
    ]);
    expect(evidenceProblems(["fluid"], table(phone("fluid", "iPhone 17 Pro, iOS 27.3")))).toEqual(
      [],
    );
  });

  it("names heavy items that exist", () => {
    for (const name of heavyItems) {
      const files = ["src", "effects"].map((folder) =>
        fileURLToPath(new URL(`../../packages/ui/${folder}/${name}/item.json`, import.meta.url)),
      );
      expect(files.some(existsSync), name).toBe(true);
    }
  });

  it("needs a real phone before an item turns stable", () => {
    const before = [item("pattern", "preview"), item("grain", "stable"), item("beam", "internal")];
    const now = [item("pattern", "stable"), item("grain", "stable"), item("beam", "preview")];
    expect(stableItems(before, now)).toEqual(["pattern"]);
    expect(evidenceProblems([], "", ["pattern"])).toHaveLength(1);
    expect(evidenceProblems([], table(phone("pattern", simulator)), ["pattern"])).toEqual([
      "pattern: needs a real phone before it turns stable",
    ]);
    const real = table("| pattern | | | iPhone 17 Pro, iOS 27.3 | |");
    expect(evidenceProblems([], real, ["pattern"])).toEqual([]);
  });

  it("asks for it in a pull request template, whose empty table doesn't pass", () => {
    for (const column of columns) expect(template).toContain(`| ${column} `);
    expect(evidenceProblems(["pattern"], template)).toHaveLength(1);
  });

  it("runs on every pull request, as a job the required check waits for", () => {
    const workflow = read(".github/workflows/ci.yml");
    expect(workflow).toContain('node scripts/checks/check-motion-release.mjs "$BASE"');
    expect(workflow.slice(workflow.indexOf("  check:\n"))).toContain("        motion-release,");
  });
});
