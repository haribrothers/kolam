import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { checkRegistry, directoryFiles, themeTokenCount } from "./build";
import { findRawValues } from "./raw-values";
import { useCandidates } from "./uses";
import { planRegistryOutput, writeRegistryOutput } from "./write-registry";

let dir: string;
beforeEach(async () => {
  dir = await mkdtemp(path.join(tmpdir(), "kolam-authoring-"));
});
afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

async function put(file: string, content: string) {
  await mkdir(path.dirname(path.join(dir, file)), { recursive: true });
  await writeFile(path.join(dir, file), content);
}

const component = (name: string, extra: Record<string, unknown> = {}) => ({
  name,
  kind: "component",
  version: "1.0.0",
  title: name,
  files: [`registry/ui/${name}.tsx`],
  ...extra,
});

describe("US-CLI-21", () => {
  it("resolves bare uses to Kolam first and scoped uses to their scope only", () => {
    expect(useCandidates("card", "@acme")).toEqual([
      { from: "kolam", name: "card" },
      { from: "same", name: "card" },
    ]);
    expect(useCandidates("card", "github:acme/acme-ui@v1")).toHaveLength(2);
    expect(useCandidates("@other/chart", "@acme")).toEqual([
      { from: "scope", scope: "@other", name: "chart" },
    ]);
    expect(useCandidates("card", "kolam")).toEqual([{ from: "kolam", name: "card" }]);
    expect(useCandidates("card", "https://acme.example/r/data-card.json")).toEqual([
      { from: "kolam", name: "card" },
    ]);
  });

  it("checks that UI and hook imports name a file of the item or an item it uses", async () => {
    await put(
      "registry/ui/data-card.tsx",
      'import { Card } from "@/components/ui/card";\nimport { Chart } from "@/components/ui/chart";\n',
    );
    const result = await checkRegistry(
      { name: "acme", items: [component("data-card", { uses: ["card"] })] },
      directoryFiles(dir),
      { externalUses: true, imports: true },
    );
    expect(result.externalUses).toEqual([{ item: "data-card", name: "card" }]);
    expect(result.problems.map((p) => [p.check, p.message])).toEqual([
      [
        "aliases",
        "data-card.tsx:2 imports @/components/ui/chart, which isn't a file of data-card or an item it uses. Add chart to uses.",
      ],
    ]);
  });
});

describe("US-CLI-22", () => {
  it("groups problems by check: names, files, secrets, status", async () => {
    await put("registry/ui/a.tsx", "export const a = 1;\n");
    await put("registry/ui/leak.tsx", `export const t = "kol_cli_${"x".repeat(20)}";\n`);
    const result = await checkRegistry(
      {
        name: "acme",
        items: [
          component("a"),
          component("b", { files: ["registry/ui/nope.tsx"] }),
          component("leak"),
          component("early", { version: "2.0.0", status: "preview", files: ["registry/ui/a.tsx"] }),
          component("index", { files: ["registry/ui/a.tsx"] }),
        ],
      },
      directoryFiles(dir),
    );
    expect(result.problems.map((p) => p.check).sort()).toEqual(["names"]);
    const second = await checkRegistry(
      {
        name: "acme",
        items: [
          component("a"),
          component("b", { files: ["registry/ui/nope.tsx"] }),
          component("leak"),
          component("early", { version: "2.0.0", status: "preview", files: ["registry/ui/a.tsx"] }),
        ],
      },
      directoryFiles(dir),
    );
    expect(second.problems.map((p) => p.check)).toEqual(["files", "secrets", "status"]);
  });

  it("lists raw values with sizes, and counts a theme's tokens once per name", async () => {
    expect(findRawValues('"h-[38px] w-[12px]"').map((v) => v.text)).toEqual([]);
    expect(findRawValues('"h-[38px]"', { sizes: true })).toEqual([
      { line: 1, column: 2, kind: "size", text: "h-[38px]" },
    ]);
    expect(
      themeTokenCount({
        tokens: { light: { a: "#000", b: "#111" }, dark: { a: "#fff", c: "#eee" } },
      }),
    ).toBe(3);
  });

  it("never plans over a built version with different content, and keeps other files", async () => {
    const item = {
      name: "data-card",
      kind: "component" as const,
      version: "1.2.0",
      title: "Data card",
      status: "stable" as const,
      files: [],
      docs: "# Data card\n",
    };
    const index = { name: "acme", items: [] };
    const out = path.join(dir, "out");
    const plan = await planRegistryOutput(out, [item], index);
    expect(plan.files.map((f) => f.path)).toEqual([
      "data-card.json",
      "data-card/1.2.0.json",
      "data-card.md",
      "index.json",
    ]);
    await writeRegistryOutput(out, plan.files);
    await put("out/old/0.1.0.json", "{}");
    expect((await planRegistryOutput(out, [item], index)).changedVersions).toEqual([]);
    const changed = await planRegistryOutput(out, [{ ...item, title: "Other" }], index);
    expect(changed.changedVersions).toEqual([{ name: "data-card", version: "1.2.0" }]);
    expect(changed.files.map((f) => f.path)).toEqual(["index.json"]);
  });
});
