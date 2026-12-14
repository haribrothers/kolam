import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, kolam, project, readJson, registry, type TestItem } from "./support";

afterEach(cleanup);

const illustrationFolder = fileURLToPath(new URL("../../../ui/src/illustration/", import.meta.url));

/** The real Illustration component, built from its source folder like the Kolam registry builds it. */
async function illustrationItem(): Promise<TestItem> {
  const item = JSON.parse(await readFile(path.join(illustrationFolder, "item.json"), "utf8"));
  return {
    name: item.name,
    kind: item.kind,
    version: item.version,
    status: item.status,
    files: {
      "registry/ui/illustration.tsx": await readFile(
        path.join(illustrationFolder, "illustration.tsx"),
        "utf8",
      ),
    },
  };
}

async function setUp(extra: Record<string, unknown> = {}) {
  const dir = await project("next-app");
  await writeFile(
    path.join(dir, "kolam.json"),
    JSON.stringify({ tailwind: { css: "src/app/globals.css" }, rsc: true, ...extra }, null, 2),
  );
  return dir;
}

const svg = (body: string, viewBox = "0 0 160 120") =>
  `<?xml version="1.0"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="160" height="120" viewBox="${viewBox}" fill="none">${body}</svg>\n`;

async function brandArt(dir: string, files: Record<string, string>) {
  const folder = path.join(dir, "brand-art");
  await mkdir(folder, { recursive: true });
  for (const [name, content] of Object.entries(files)) {
    await writeFile(path.join(folder, name), content);
  }
}

const files = {
  "Rocket Launch.svg": svg(
    [
      '<path d="M20 100L140 20" stroke="#1F2937" stroke-width="2"/>',
      '<circle cx="80" cy="60" r="12" fill="#E4572E"/>',
      '<circle cx="20" cy="20" r="3" fill="#D6D3D1"/>',
      '<path d="M10 10h20" stroke="#6B7280"/>',
    ].join(""),
  ),
  "tracker.svg": svg(
    '<script>alert(1)</script><path d="M2 2h20" onclick="steal()" stroke="#111"/><image href="https://example.com/a.png"/>',
  ),
};

const drawing = (dir: string, name: string) =>
  readFile(path.join(dir, `src/lib/illustrations/brand/${name}.tsx`), "utf8");

describe("US-ICN-11 kolam illustrations add-pack", () => {
  it("turns each SVG into a drawing named brand/<file name in kebab-case>", async () => {
    const dir = await setUp();
    await brandArt(dir, files);
    const run = await kolam(["illustrations", "add-pack", "./brand-art", "--name", "brand"], {
      cwd: dir,
    });
    expect(run.exitCode).toBe(0);
    const rocket = await drawing(dir, "rocket-launch");
    expect(rocket).toContain("export function RocketLaunch(");
    expect(rocket).toContain('viewBox="0 0 160 120"');
    const index = await readFile(path.join(dir, "src/lib/illustrations/brand/index.ts"), "utf8");
    expect(index).toContain('"rocket-launch": RocketLaunch,');
    expect(run.stdout).toContain('<Illustration name="brand/rocket-launch" />');
  });

  it("maps the darkest line to foreground, the most saturated colour to accent and the light rest to faint-foreground", async () => {
    const dir = await setUp();
    await brandArt(dir, files);
    await kolam(["illustrations", "add-pack", "./brand-art", "--name", "brand"], { cwd: dir });
    const rocket = await drawing(dir, "rocket-launch");
    expect(rocket).toContain('style={{ stroke: "var(--foreground)" }}');
    expect(rocket).toContain('style={{ fill: "var(--accent)" }}');
    expect(rocket).toContain('style={{ fill: "var(--faint-foreground)" }}');
    expect(rocket).toContain('style={{ stroke: "var(--faint-foreground)" }}');
    expect(rocket).not.toMatch(/#[0-9A-Fa-f]{3,6}\b/);
  });

  it("keeps the colours as drawn with --keep-colours", async () => {
    const dir = await setUp();
    await brandArt(dir, files);
    await kolam(["illustrations", "add-pack", "./brand-art", "--name", "brand", "--keep-colours"], {
      cwd: dir,
    });
    const rocket = await drawing(dir, "rocket-launch");
    expect(rocket).toContain('stroke="#1F2937"');
    expect(rocket).toContain('fill="#E4572E"');
    expect(rocket).not.toContain("var(--");
    const config = await readJson(path.join(dir, "kolam.json"));
    expect(config.illustrationPacks).toEqual([
      { name: "brand", dir: "./brand-art", keepColours: true },
    ]);
  });

  it("removes scripts, event handlers and outside references, and says which files it cleaned", async () => {
    const dir = await setUp();
    await brandArt(dir, files);
    const run = await kolam(["illustrations", "add-pack", "./brand-art", "--name", "brand"], {
      cwd: dir,
    });
    expect(run.stdout).toMatch(/! Cleaned "tracker\.svg": removed .*a script/);
    expect(run.stdout).not.toContain('Cleaned "Rocket Launch.svg"');
    const tracker = await drawing(dir, "tracker");
    expect(tracker).not.toMatch(/script|alert|onClick|onclick|example\.com|<image/);
  });

  it("records the pack in kolam.json", async () => {
    const dir = await setUp();
    await brandArt(dir, files);
    await kolam(["illustrations", "add-pack", "./brand-art", "--name", "brand"], { cwd: dir });
    const config = await readJson(path.join(dir, "kolam.json"));
    expect(config.illustrationPacks).toEqual([
      { name: "brand", dir: "./brand-art", keepColours: false },
    ]);
  });

  it("points the installed Illustration file at the pack, and keeps it there on update", async () => {
    const server = await registry([await illustrationItem()]);
    const dir = await setUp();
    const env = { KOLAM_REGISTRY_URL: server.url };
    await brandArt(dir, files);
    expect((await kolam(["add", "illustration"], { cwd: dir, env })).exitCode).toBe(0);
    const run = await kolam(["illustrations", "add-pack", "./brand-art", "--name", "brand"], {
      cwd: dir,
    });
    expect(run.exitCode).toBe(0);
    const file = await readFile(path.join(dir, "src/components/ui/illustration.tsx"), "utf8");
    expect(file).toContain(
      'import { pack as brandIllustrations } from "@/lib/illustrations/brand";',
    );
    expect(file).toContain(
      'const illustrationPacks: Readonly<Record<string, IllustrationPack>> = { "brand": brandIllustrations };',
    );
    // Nobody edited the file, so it still counts as installed as-is.
    const diff = await kolam(["diff", "illustration", "--exit-code"], { cwd: dir, env });
    expect(diff.exitCode).toBe(0);
  });

  it("rewrites only the drawings whose files changed when run again", async () => {
    const dir = await setUp();
    await brandArt(dir, files);
    await kolam(["illustrations", "add-pack", "./brand-art", "--name", "brand"], { cwd: dir });
    await brandArt(dir, { "tracker.svg": svg('<path d="M3 3h18" stroke="#000"/>') });
    const run = await kolam(
      ["illustrations", "add-pack", "./brand-art", "--name", "brand", "--json"],
      { cwd: dir },
    );
    expect(run.exitCode).toBe(0);
    const { result } = JSON.parse(run.stdout);
    expect(result.written).toEqual(["src/lib/illustrations/brand/tracker.tsx"]);
    expect(result.unchanged).toBe(2);
  });

  it("stops with an error naming both files when two map to the same name", async () => {
    const dir = await setUp();
    await brandArt(dir, {
      "Rocket Launch.svg": svg('<path d="M4 20L20 4"/>'),
      "rocket-launch.svg": svg('<path d="M4 4L20 20"/>'),
    });
    const run = await kolam(["illustrations", "add-pack", "./brand-art", "--name", "brand"], {
      cwd: dir,
    });
    expect(run.exitCode).toBe(1);
    expect(run.stdout).toContain(
      '"Rocket Launch.svg" and "rocket-launch.svg" both become the illustration "brand/rocket-launch"',
    );
    expect((await readJson(path.join(dir, "kolam.json"))).illustrationPacks).toBeUndefined();
  });
});
