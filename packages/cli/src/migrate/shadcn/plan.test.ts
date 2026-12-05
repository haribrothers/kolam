import { readFile } from "node:fs/promises";
import path from "node:path";
import { fixtureDirectory } from "@internal/testing/fixtures";
import { readTsconfigPaths } from "@kolamui/registry";
import { describe, expect, it } from "vitest";
import { componentHash, normalizeComponent } from "./hash";
import { type ShadcnMap, shadcnMap } from "./map";
import { buildPlan, defaultAction, fileState, readComponentsJson } from "./plan";

const root = fixtureDirectory("shadcn-next-app");

async function plan(map: ShadcnMap = shadcnMap) {
  const componentsJson = await readComponentsJson(root);
  if (!componentsJson) throw new Error("no components.json");
  return buildPlan({
    root,
    componentsJson,
    paths: await readTsconfigPaths(root),
    css: {
      path: "app/globals.css",
      text: await readFile(path.join(root, "app/globals.css"), "utf8"),
    },
    map,
  });
}

describe("US-CLI-36", () => {
  it("maps each component and says whether it was edited since the published copy", async () => {
    const { matched, unmatched, foreign } = await plan();
    expect(matched.map((r) => [path.basename(r.file), r.kolam, r.state, r.propsDiffer])).toEqual([
      ["button.tsx", "button", "unchanged", false],
      ["card.tsx", "card", "edited", false],
      ["dialog.tsx", "dialog", "unchanged", false],
      ["input.tsx", "input", "unknown", false],
      ["label.tsx", "label", "unchanged", false],
      ["sheet.tsx", "sheet", "unchanged", false],
      ["sonner.tsx", "toast", "unchanged", false],
    ]);
    expect(unmatched).toEqual(["components/ui/form.tsx"]);
    expect(foreign).toEqual(["components/ui/shimmer-button.tsx"]);
  });

  it("counts the CSS variables to map and keep, and lists the files it would edit", async () => {
    const result = await plan();
    expect(result.variables.mapped.map((v) => v.from)).toContain("--card");
    expect(result.variables.mapped).toHaveLength(25);
    expect(result.variables.kept).toEqual([
      "--sidebar-foreground",
      "--sidebar-primary",
      "--sidebar-primary-foreground",
      "--sidebar-accent",
      "--sidebar-accent-foreground",
      "--sidebar-border",
      "--sidebar-ring",
      "--brand-glow",
    ]);
    expect(result.files).toEqual(
      expect.arrayContaining([
        "app/globals.css",
        "kolam.json",
        "components/ui/button.tsx",
        "components/ui/sonner.tsx",
        "components/ui/toast.tsx",
        "app/page.tsx",
        "app/layout.tsx",
      ]),
    );
    expect(result.blocks).toEqual(["components/login-form.tsx"]);
  });

  it("hashes published copies the same whatever the aliases, quotes stay and use client", () => {
    const published = 'import { cn } from "cn"\nexport const a = 1\n';
    const installed =
      '"use client"\r\n\r\nimport { cn } from "~/lib/utils"\r\nexport const a = 1  \r\n';
    expect(normalizeComponent(installed)).toBe(normalizeComponent(published));
    expect(componentHash(installed)).toBe(componentHash(published));
    expect(componentHash("import { cn } from 'cn'\nexport const a = 1\n")).not.toBe(
      componentHash(published),
    );
  });

  it("treats files that match no known version as unknown", () => {
    const entry = { kolam: "x", hashes: [componentHash("a\n")], lines: "" };
    expect(fileState("a\n", entry)).toBe("unchanged");
    expect(fileState("something else entirely\n", entry)).toBe("unknown");
  });
});

describe("US-CLI-37", () => {
  it("defaults unchanged files to Replace, edited ones to Keep and differing props to Review", () => {
    expect(defaultAction("unchanged", false)).toBe("replace");
    expect(defaultAction("edited", false)).toBe("keep");
    expect(defaultAction("unknown", false)).toBe("keep");
    expect(defaultAction("unchanged", true)).toBe("review");
  });

  it("flags a component as props differ when shadcn exports something its Kolam item lacks", async () => {
    const map = structuredClone(shadcnMap);
    map.components.sheet = { ...map.components.sheet, kolam: "sheet", missing: ["SheetHandle"] };
    const row = (await plan(map)).matched.find((r) => r.name === "sheet");
    expect(row).toMatchObject({ state: "unchanged", propsDiffer: true, default: "review" });
  });
});
