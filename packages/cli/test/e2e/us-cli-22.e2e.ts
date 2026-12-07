import { readdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { kolamPieces, put, registryProject } from "./authoring";
import { cleanup, kolam, readJson, registry } from "./support";

afterEach(cleanup);

/** 64 theme tokens: 32 names set in light and dark. */
const tokens = Object.fromEntries(
  Array.from({ length: 32 }, (_, i) => [`chart-${i + 1}`, "#0F766E"]),
);
const themeTokens = {
  light: Object.fromEntries(Object.entries(tokens).map(([k, v]) => [k, v])),
  dark: Object.fromEntries(Array.from({ length: 32 }, (_, i) => [`avatar-${i + 1}`, "#2DD4BF"])),
};

/** The three sample items: a component with a hook file, a theme and a block of four files. */
function sampleManifest(extra: Record<string, unknown>[] = []) {
  return {
    name: "acme",
    homepage: "https://design.acme.example",
    kolam: ">=0.0.0",
    items: [
      {
        name: "data-card",
        kind: "component",
        version: "1.2.0",
        title: "Data card",
        summary: "A card with a number and a trend.",
        primitives: ["base-ui", "radix"],
        packages: ["@kolamui/motion"],
        uses: ["card", "badge"],
        files: ["registry/ui/data-card.tsx", "registry/hooks/use-count-up.ts"],
      },
      {
        name: "acme-theme",
        kind: "theme",
        version: "1.0.0",
        title: "Acme theme",
        tokens: themeTokens,
      },
      {
        name: "invoice-01",
        kind: "block",
        version: "0.3.0",
        status: "preview",
        title: "Invoice",
        files: ["registry/blocks/invoice-01/*"],
      },
      ...extra,
    ],
  };
}

const sampleFiles: Record<string, string> = {
  "registry/ui/data-card.tsx":
    'import { Card } from "@/components/ui/card";\nimport { useCountUp } from "@/hooks/use-count-up";\n\nexport function DataCard({ value }: { value: number }) {\n  return <Card>{useCountUp(value)}</Card>;\n}\n',
  "registry/hooks/use-count-up.ts":
    "export function useCountUp(value: number) {\n  return value;\n}\n",
  "registry/blocks/invoice-01/invoice-01.tsx": "export function Invoice01() {\n  return null;\n}\n",
  "registry/blocks/invoice-01/line-items.tsx": "export function LineItems() {\n  return null;\n}\n",
  "registry/blocks/invoice-01/totals.tsx": "export function Totals() {\n  return null;\n}\n",
  "registry/blocks/invoice-01/data.ts": "export const lines = [];\n",
};

async function sample(extra: Record<string, unknown>[] = [], files: Record<string, string> = {}) {
  const kolamRegistry = await registry(kolamPieces);
  const dir = await registryProject(sampleManifest(extra), { ...sampleFiles, ...files });
  return { dir, env: { KOLAM_REGISTRY_URL: kolamRegistry.url } };
}

async function snapshot(dir: string): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  const walk = async (folder: string) => {
    for (const entry of await readdir(folder, { withFileTypes: true })) {
      const full = path.join(folder, entry.name);
      if (entry.isDirectory()) await walk(full);
      else out[path.relative(dir, full)] = await readFile(full, "utf8");
    }
  };
  await walk(dir);
  return out;
}

describe("US-CLI-22", () => {
  it("prints a line per item, the index, the checks and the real timing", async () => {
    const { dir, env } = await sample();
    const run = await kolam(["build"], { cwd: dir, env });
    expect(run.exitCode).toBe(0);
    const lines = run.stdout.trim().split("\n");
    expect(lines[0]).toMatch(/^✔ data-card → public\/r\/data-card\.json · 2 files · \d+\.\d kB$/);
    expect(lines[1]).toMatch(
      /^✔ acme-theme → public\/r\/acme-theme\.json · 64 tokens · \d+\.\d kB$/,
    );
    expect(lines[2]).toMatch(/^✔ invoice-01 → public\/r\/invoice-01\.json · 4 files · \d+\.\d kB$/);
    expect(lines[3]).toBe("✔ public/r/index.json index of 3 items");
    expect(lines[4]).toBe(
      "Checks: schema ✔ names ✔ files ✔ no secrets ✔ aliases ✔ raw values ✔ status ✔",
    );
    expect(lines[5]).toMatch(/^Built 3 items in \d+\.\d s$/);
    const size = (await stat(path.join(dir, "public/r/data-card.json"))).size;
    expect(lines[0]).toContain(`${(size / 1000).toFixed(1)} kB`);
  });

  it("writes name, kind, version, status, packages, uses and files with content and sha256", async () => {
    const { dir, env } = await sample();
    await kolam(["build"], { cwd: dir, env });
    const item = await readJson(path.join(dir, "public/r/data-card.json"));
    expect(item).toMatchObject({
      name: "data-card",
      kind: "component",
      version: "1.2.0",
      status: "stable",
      packages: ["@kolamui/motion"],
      uses: ["card", "badge"],
    });
    expect(item.files).toEqual([
      {
        path: "data-card.tsx",
        target: "ui",
        content: sampleFiles["registry/ui/data-card.tsx"],
        sha256: expect.stringMatching(/^sha256-/),
      },
      {
        path: "use-count-up.ts",
        target: "hooks",
        content: sampleFiles["registry/hooks/use-count-up.ts"],
        sha256: expect.stringMatching(/^sha256-/),
      },
    ]);
  });

  it("writes the immutable versioned copy next to the latest file", async () => {
    const { dir, env } = await sample();
    await kolam(["build"], { cwd: dir, env });
    expect(await readFile(path.join(dir, "public/r/data-card/1.2.0.json"), "utf8")).toBe(
      await readFile(path.join(dir, "public/r/data-card.json"), "utf8"),
    );
  });

  it("refuses to build a version again with different content", async () => {
    const { dir, env } = await sample();
    await kolam(["build"], { cwd: dir, env });
    await put(dir, "registry/hooks/use-count-up.ts", "export const changed = 1;\n");
    const before = await snapshot(path.join(dir, "public/r"));
    const run = await kolam(["build"], { cwd: dir, env });
    expect(run.exitCode).toBe(1);
    expect(run.stdout).toContain(
      "✖ data-card 1.2.0 is already built with different content. Bump its version.",
    );
    expect(await snapshot(path.join(dir, "public/r"))).toEqual(before);
  });

  it("changes nothing in public/r on a ✖ line, and still writes with ! lines unless --strict", async () => {
    const { dir, env } = await sample();
    await kolam(["build"], { cwd: dir, env });
    const before = await snapshot(path.join(dir, "public/r"));

    const broken = sampleManifest([
      {
        name: "chart",
        kind: "component",
        version: "0.1.0",
        title: "Chart",
        files: ["registry/ui/missing.tsx"],
      },
    ]);
    await writeFile(path.join(dir, "kolam-registry.json"), JSON.stringify(broken));
    const failed = await kolam(["build"], { cwd: dir, env });
    expect(failed.exitCode).toBe(1);
    expect(failed.stdout).toContain("✖ registry/ui/missing.tsx doesn't exist.");
    expect(failed.stdout).toContain("files ✖");
    expect(failed.stdout).toContain("Nothing in public/r was changed.");
    expect(await snapshot(path.join(dir, "public/r"))).toEqual(before);

    const warned = sampleManifest([
      {
        name: "badge-dot",
        kind: "component",
        version: "1.0.0",
        title: "Badge dot",
        files: ["registry/ui/badge-dot.tsx"],
      },
    ]);
    await writeFile(path.join(dir, "kolam-registry.json"), JSON.stringify(warned));
    await put(dir, "registry/ui/badge-dot.tsx", 'export const dot = "bg-[#1F7A4D]";\n');
    const strict = await kolam(["build", "--strict"], { cwd: dir, env });
    expect(strict.exitCode).toBe(1);
    expect(strict.stdout).toContain("! badge-dot.tsx:1 uses #1F7A4D. Use bg-success.");
    expect(await snapshot(path.join(dir, "public/r"))).toEqual(before);
    const loose = await kolam(["build"], { cwd: dir, env });
    expect(loose.exitCode).toBe(0);
    expect(loose.stdout).toContain("! badge-dot.tsx:1 uses #1F7A4D. Use bg-success.");
    expect(loose.stdout).toContain("raw values !");
    expect(await stat(path.join(dir, "public/r/badge-dot/1.0.0.json"))).toBeTruthy();
  });

  it("includes every file a glob matches", async () => {
    const { dir, env } = await sample();
    await kolam(["build"], { cwd: dir, env });
    const item = await readJson(path.join(dir, "public/r/invoice-01.json"));
    expect(item.files.map((f: { path: string }) => f.path)).toEqual([
      "data.ts",
      "invoice-01.tsx",
      "line-items.tsx",
      "totals.tsx",
    ]);
  });

  it("fails the names check for an item named index or a name used twice", async () => {
    const { dir, env } = await sample([
      {
        name: "index",
        kind: "lib",
        version: "1.0.0",
        title: "Index",
        files: ["registry/blocks/invoice-01/data.ts"],
      },
    ]);
    const run = await kolam(["build"], { cwd: dir, env });
    expect(run.exitCode).toBe(1);
    expect(run.stdout).toContain("The name index is reserved.");
    expect(run.stdout).toContain("names ✖");

    await writeFile(
      path.join(dir, "kolam-registry.json"),
      JSON.stringify(
        sampleManifest([
          {
            name: "acme-theme",
            kind: "theme",
            version: "1.0.0",
            title: "Again",
            tokens: themeTokens,
          },
        ]),
      ),
    );
    const twice = await kolam(["build"], { cwd: dir, env });
    expect(twice.stdout).toContain("The name acme-theme is used by more than one item.");
    expect(twice.stdout).toContain("names ✖");
  });

  it("fails the files check for a file outside the project or a target outside the consumer's", async () => {
    const { dir, env } = await sample([
      {
        name: "outside",
        kind: "lib",
        version: "1.0.0",
        title: "Outside",
        files: ["../elsewhere.ts"],
      },
    ]);
    await writeFile(path.join(dir, "..", "elsewhere.ts"), "export const a = 1;\n");
    const run = await kolam(["build"], { cwd: dir, env });
    expect(run.exitCode).toBe(1);
    expect(run.stdout).toContain("✖ ../elsewhere.ts is outside the registry project.");
    expect(run.stdout).toContain("files ✖");

    await writeFile(
      path.join(dir, "kolam-registry.json"),
      JSON.stringify(
        sampleManifest([
          {
            name: "escape",
            kind: "lib",
            version: "1.0.0",
            title: "Escape",
            files: [{ path: "registry/blocks/invoice-01/data.ts", target: "../../.ssh" }],
          },
        ]),
      ),
    );
    const target = await kolam(["build"], { cwd: dir, env });
    expect(target.exitCode).toBe(1);
    expect(target.stdout).toContain("files ✖");
    expect(target.stdout).toContain("items.3.files.0");
  });

  it("refuses a theme from a Studio link until Studio themes are available", async () => {
    const { dir, env } = await sample([
      {
        name: "studio-theme",
        kind: "theme",
        version: "1.0.0",
        title: "Studio",
        from: "https://kolamui.com/t/acme-7c1",
      },
    ]);
    const run = await kolam(["build"], { cwd: dir, env });
    expect(run.exitCode).toBe(1);
    expect(run.stdout).toContain(
      "✖ studio-theme takes its tokens from a Studio theme link, which isn't available yet. Put the tokens in the item instead.",
    );
  });
});
