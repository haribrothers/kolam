import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { columns, evidenceProblems, releasedItems } from "../checks/check-motion-release.mjs";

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
