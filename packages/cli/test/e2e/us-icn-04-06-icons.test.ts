import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, kolam, project, readJson, registry, type TestItem } from "./support";

afterEach(cleanup);

const iconFolder = fileURLToPath(new URL("../../../ui/lib/icon/", import.meta.url));

/** The real icon item, built from its source folder the way the Kolam registry builds it. */
async function iconItem(): Promise<TestItem> {
  const item = JSON.parse(await readFile(path.join(iconFolder, "item.json"), "utf8"));
  return {
    name: item.name,
    kind: item.kind,
    version: item.version,
    status: item.status,
    packages: item.packages,
    target: item.target,
    files: { "registry/lib/icon.tsx": await readFile(path.join(iconFolder, "icon.tsx"), "utf8") },
  };
}

/** A component that asks for icons by name, one of them twice. */
const toolbarItem: TestItem = {
  name: "toolbar-icons",
  kind: "component",
  files: {
    "registry/ui/toolbar-icons.tsx": [
      'import { Icon } from "@/components/ui/icon";',
      "export function ToolbarIcons() {",
      '  return <><Icon name="calendar" /><Icon name="git-branch" /><Icon name="git-branch" size="lg" /></>;',
      "}",
      "",
    ].join("\n"),
  },
};

async function setUp(extra: Record<string, unknown> = {}) {
  const dir = await project("next-app");
  // The fixture lists @kolamui/icons so installed files type-check; this project doesn't have it.
  const manifest = await readJson(path.join(dir, "package.json"));
  delete manifest.dependencies["@kolamui/icons"];
  await writeFile(path.join(dir, "package.json"), JSON.stringify(manifest, null, 2));
  await writeFile(
    path.join(dir, "kolam.json"),
    JSON.stringify({ tailwind: { css: "src/app/globals.css" }, rsc: true, ...extra }, null, 2),
  );
  return dir;
}

const iconFile = (dir: string) => readFile(path.join(dir, "src/components/ui/icon.tsx"), "utf8");

describe("US-ICN-04", () => {
  it('kolam icons use phosphor sets "iconLibrary": "phosphor" and installs the Phosphor package', async () => {
    const dir = await setUp();
    const run = await kolam(["icons", "use", "phosphor"], { cwd: dir });
    expect(run.exitCode).toBe(0);
    expect((await readJson(path.join(dir, "kolam.json"))).iconLibrary).toBe("phosphor");
    expect(run.installs).toEqual(["npm install @kolamui/icons @phosphor-icons/react"]);
    expect(run.stdout).toContain('kolam.json → "iconLibrary": "phosphor"');
  });

  it("points the installed icon file at the new pack, so components need no edits", async () => {
    const server = await registry([await iconItem()]);
    const dir = await setUp();
    const env = { KOLAM_REGISTRY_URL: server.url };
    const add = await kolam(["add", "icon"], { cwd: dir, env });
    expect(add.exitCode).toBe(0);
    expect(add.installs).toEqual(["npm install @kolamui/icons"]);
    expect(await iconFile(dir)).toContain(
      'import { lucide as pack } from "@kolamui/icons/lucide";',
    );

    const use = await kolam(["icons", "use", "phosphor"], { cwd: dir });
    expect(use.exitCode).toBe(0);
    const file = await iconFile(dir);
    expect(file).toContain('import { phosphor as pack } from "@kolamui/icons/phosphor";');
    expect(file).not.toContain("@kolamui/icons/lucide");
    // Nobody edited the file, so it still counts as installed as-is: diff sees nothing to merge.
    const diff = await kolam(["diff", "icon", "--exit-code"], { cwd: dir, env });
    expect(diff.exitCode).toBe(0);
  });

  it("writes the pack, iconStyle and iconMap from kolam.json when the icon item is added", async () => {
    const server = await registry([await iconItem()]);
    const dir = await setUp({
      iconLibrary: "heroicons",
      iconStyle: "solid",
      iconMap: { sparkles: "star" },
    });
    const add = await kolam(["add", "icon"], { cwd: dir, env: { KOLAM_REGISTRY_URL: server.url } });
    expect(add.exitCode).toBe(0);
    expect(add.installs).toEqual(["npm install @heroicons/react @kolamui/icons"]);
    const file = await iconFile(dir);
    expect(file).toContain('import { heroicons as pack } from "@kolamui/icons/heroicons";');
    expect(file).toContain('const iconStyle: string | undefined = "solid";');
    expect(file).toContain('const iconMap: IconMap = {"sparkles":"star"};');
  });

  it("refuses an unknown pack with E_VALIDATION and lists the valid ones", async () => {
    const dir = await setUp();
    const run = await kolam(["icons", "use", "fontawesome", "--json"], { cwd: dir });
    expect(run.exitCode).toBe(1);
    const envelope = JSON.parse(run.stdout);
    expect(envelope.ok).toBe(false);
    expect(envelope.error.code).toBe("E_VALIDATION");
    expect(envelope.error.message).toContain(
      'There\'s no icon pack called "fontawesome". Use one of: lucide, phosphor, tabler, heroicons, remix, hugeicons.',
    );
    expect((await readJson(path.join(dir, "kolam.json"))).iconLibrary).toBeUndefined();
    expect(run.installs).toEqual([]);
  });

  it("kolam init --icons tabler ends up as kolam icons use tabler does", async () => {
    const viaInit = await project("next-app");
    const init = await kolam(["init", "--yes", "--no-ai", "--icons", "tabler"], { cwd: viaInit });
    expect(init.exitCode).toBe(0);

    const viaUse = await project("next-app");
    expect((await kolam(["init", "--yes", "--no-ai"], { cwd: viaUse })).exitCode).toBe(0);
    const use = await kolam(["icons", "use", "tabler"], { cwd: viaUse });
    expect(use.exitCode).toBe(0);

    const a = await readJson(path.join(viaInit, "kolam.json"));
    const b = await readJson(path.join(viaUse, "kolam.json"));
    expect(a.iconLibrary).toBe("tabler");
    expect(b.iconLibrary).toBe("tabler");
    const packages = (installs: string[]) =>
      installs.flatMap((line) => line.split(" ").slice(2)).filter((name) => /icons/.test(name));
    // The fixture already lists @kolamui/icons, so both only add Tabler's package.
    expect(packages(init.installs)).toEqual(["@tabler/icons-react"]);
    expect(packages(use.installs)).toEqual(["@tabler/icons-react"]);
  });
});

/** A built item from Kolam's registry source project, as the test registry takes it. */
interface SourceItem {
  name: string;
  kind: string;
  version: string;
  status?: TestItem["status"];
  uses?: string[];
  packages?: string[];
  primitives?: ("base-ui" | "radix")[];
  primitivePackages?: Record<string, string[]>;
  files: (string | { path: string; target: string })[];
  variants?: { radix?: { files: string[] } };
}

/**
 * Kolam's own components and the icon item, built from packages/ui the way the Kolam registry
 * builds them: components import `@/components/ui/icon` and list "icon" in uses.
 */
async function kolamItems(names: string[]): Promise<TestItem[]> {
  const out = await mkdtemp(path.join(tmpdir(), "kolam-source-"));
  sourceDirs.push(out);
  // The registry build is a private workspace package, loaded by path so the CLI's type-check
  // leaves its sources alone.
  const build = new URL("../../../registry-build/src/kolam-items.ts", import.meta.url).href;
  const { writeSourceProject } = (await import(/* @vite-ignore */ build)) as {
    writeSourceProject(uiSrc: string, outDir: string): Promise<{ items: SourceItem[] }>;
  };
  const manifest = await writeSourceProject(
    fileURLToPath(new URL("../../../ui/src", import.meta.url)),
    out,
  );
  const read = async (files: string[]) =>
    Object.fromEntries(
      await Promise.all(
        files.map(async (file) => [file, await readFile(path.join(out, file), "utf8")] as const),
      ),
    );
  const items: TestItem[] = [];
  for (const name of names) {
    const item = manifest.items.find((entry) => entry.name === name) as SourceItem;
    const files = item.files.map((file) => (typeof file === "string" ? file : file.path));
    const first = item.files[0];
    const target = typeof first === "object" ? first.target : undefined;
    items.push({
      name: item.name,
      kind: item.kind as TestItem["kind"],
      version: item.version,
      status: item.status,
      ...(item.uses ? { uses: item.uses } : {}),
      ...(item.packages ? { packages: item.packages } : {}),
      ...(item.primitives ? { primitives: item.primitives } : {}),
      ...(item.primitivePackages ? { primitivePackages: item.primitivePackages } : {}),
      ...(target ? { target } : {}),
      files: await read(files),
      ...(item.variants?.radix ? { radixFiles: await read(item.variants.radix.files) } : {}),
    });
  }
  return items;
}

const sourceDirs: string[] = [];
afterEach(async () => {
  for (const dir of sourceDirs.splice(0)) await rm(dir, { recursive: true, force: true });
});

describe("US-ICN-04 installed components", () => {
  const components = ["alert", "accordion", "badge", "checkbox", "copy-button"];
  const componentFile = (dir: string, name: string) =>
    readFile(path.join(dir, "src/components/ui", `${name}.tsx`), "utf8");

  it("draw their icons through the icon file, so kolam icons use phosphor switches them with no edits", async () => {
    const server = await registry(await kolamItems([...components, "icon"]));
    const dir = await setUp();
    const env = { KOLAM_REGISTRY_URL: server.url };
    const add = await kolam(["add", ...components], { cwd: dir, env });
    expect(add.exitCode, add.stdout + add.stderr).toBe(0);
    // Each component brings the icon item and @kolamui/icons with it.
    expect(add.installs.join(" ")).toContain("@kolamui/icons");
    expect(await iconFile(dir)).toContain(
      'import { lucide as pack } from "@kolamui/icons/lucide";',
    );
    const before: Record<string, string> = {};
    for (const name of components) {
      const source = await componentFile(dir, name);
      expect(source, name).toMatch(/import \{ Icon\b[^}]*\} from "@\/components\/ui\/icon";/);
      expect(source, name).toMatch(/<Icon\b/);
      expect(source, name).not.toMatch(/<svg\b|lucide-react|@kolamui\/icons/);
      before[name] = source;
    }

    const use = await kolam(["icons", "use", "phosphor"], { cwd: dir });
    expect(use.exitCode).toBe(0);
    expect(use.installs).toEqual(["npm install @kolamui/icons @phosphor-icons/react"]);
    const icon = await iconFile(dir);
    expect(icon).toContain('import { phosphor as pack } from "@kolamui/icons/phosphor";');
    expect(icon).not.toContain("@kolamui/icons/lucide");
    // The components are byte for byte as installed: the one icon file now draws them in Phosphor.
    for (const name of components) expect(await componentFile(dir, name), name).toBe(before[name]);

    // Every name the components ask for is in Phosphor, so nothing falls back or renders blank.
    const check = await kolam(["icons", "check", "--json"], { cwd: dir });
    expect(check.exitCode).toBe(0);
    const { result } = JSON.parse(check.stdout);
    expect(result.used).toBeGreaterThan(0);
    expect(result.missing).toEqual([]);

    // Nothing was edited, so diff has nothing to merge, the icon file included.
    const diff = await kolam(["diff", ...components, "icon", "--exit-code"], { cwd: dir, env });
    expect(diff.exitCode, diff.stdout + diff.stderr).toBe(0);
  });
});

async function writePage(dir: string) {
  await writeFile(
    path.join(dir, "src/app/page.tsx"),
    [
      'import { Icon } from "@/components/ui/icon";',
      'import { MapPin } from "@kolamui/icons";',
      "export default function Page() {",
      '  return <main><Icon name="calendar" /><Icon size="sm" name="git-branch" /><MapPin /><Icon name="sparkles" /></main>;',
      "}",
      "",
    ].join("\n"),
  );
}

describe("US-ICN-05", () => {
  it("counts the icons the source uses and warns about each one the pack lacks", async () => {
    const dir = await setUp({ iconLibrary: "heroicons" });
    await writePage(dir);
    const run = await kolam(["icons", "check"], { cwd: dir });
    expect(run.exitCode).toBe(0);
    expect(run.stdout).toContain("✔ 4 icons used in your project");
    expect(run.stdout).toContain(`! "git-branch" isn't in Heroicons. Using Lucide for it.`);
    expect(run.stdout).toContain(
      `Map it to another icon in kolam.json → "iconMap": { "git-branch": "link" }`,
    );
    expect(run.stdout).not.toContain('"calendar" isn');
  });

  it("stops warning about a name mapped to one the pack has", async () => {
    const dir = await setUp({ iconLibrary: "heroicons", iconMap: { "git-branch": "link" } });
    await writePage(dir);
    const run = await kolam(["icons", "check"], { cwd: dir });
    expect(run.exitCode).toBe(0);
    expect(run.stdout).not.toContain("isn't in");
  });

  it("prints the JSON envelope with --json and exits 0, or 1 with --strict", async () => {
    const dir = await setUp({ iconLibrary: "heroicons" });
    await writePage(dir);
    const run = await kolam(["icons", "check", "--json"], { cwd: dir });
    expect(run.exitCode).toBe(0);
    const envelope = JSON.parse(run.stdout);
    expect(envelope).toMatchObject({
      ok: true,
      command: "icons check",
      result: { used: 4, missing: [{ name: "git-branch", pack: "Heroicons" }] },
    });
    expect(typeof envelope.cliVersion).toBe("string");
    const strict = await kolam(["icons", "check", "--json", "--strict"], { cwd: dir });
    expect(strict.exitCode).toBe(1);
  });

  it("warns once when kolam add installs an item that uses a missing name", async () => {
    const server = await registry([toolbarItem]);
    const dir = await setUp({ iconLibrary: "heroicons" });
    const run = await kolam(["add", "toolbar-icons"], {
      cwd: dir,
      env: { KOLAM_REGISTRY_URL: server.url },
    });
    expect(run.exitCode).toBe(0);
    expect(run.stdout.split(`"git-branch" isn't in Heroicons`).length - 1).toBe(1);
    expect(run.stdout).not.toContain('"calendar" isn');
  });
});

const svg = (body: string, viewBox = "0 0 24 24") =>
  `<?xml version="1.0"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="${viewBox}" fill="none">${body}</svg>\n`;

async function brandIcons(dir: string, files: Record<string, string>) {
  const folder = path.join(dir, "brand-icons");
  await mkdir(folder, { recursive: true });
  for (const [name, content] of Object.entries(files)) {
    await writeFile(path.join(folder, name), content);
  }
}

describe("US-ICN-06", () => {
  const files = {
    "Rocket Launch.svg": svg(
      '<path d="M4 20L20 4" stroke="#1F2937" stroke-width="2"/><circle cx="8" cy="8" r="2" fill="rgb(10,20,30)"/><path d="M2 2h4" fill="none"/>',
    ),
    "Wide Logo.svg": svg('<path d="M0 0h48"/>', "0 0 48 24"),
    "tracker.svg": svg(
      '<script>alert(1)</script><path d="M2 2h20" onclick="steal()" stroke="red"/><image href="https://example.com/a.png"/><use href="#a"/><rect id="a" width="2" height="2" style="fill:#000;filter:url(https://example.com/f.svg)"/>',
    ),
  };

  it("turns each 24 × 24 SVG into an icon named after its file, in currentColor", async () => {
    const dir = await setUp();
    await brandIcons(dir, files);
    const run = await kolam(["icons", "add-pack", "./brand-icons", "--name", "brand"], {
      cwd: dir,
    });
    expect(run.exitCode).toBe(0);
    const rocket = await readFile(path.join(dir, "src/lib/icons/brand/rocket-launch.tsx"), "utf8");
    expect(rocket).toContain("export function RocketLaunch(");
    expect(rocket).toContain('stroke="currentColor"');
    expect(rocket).toContain('fill="currentColor"');
    expect(rocket).toContain('fill="none"');
    expect(rocket).not.toMatch(/#1F2937|rgb\(/);
    const index = await readFile(path.join(dir, "src/lib/icons/brand/index.ts"), "utf8");
    expect(index).toContain('"rocket-launch": RocketLaunch,');
    expect(index).toContain('import { lucide } from "@kolamui/icons/lucide";');
  });

  it("skips an SVG whose viewBox isn't 24 × 24 and names it with the reason", async () => {
    const dir = await setUp();
    await brandIcons(dir, files);
    const run = await kolam(["icons", "add-pack", "./brand-icons", "--name", "brand"], {
      cwd: dir,
    });
    expect(run.stdout).toContain('! Skipped "Wide Logo.svg": its viewBox is 48 × 24, not 24 × 24.');
    const index = await readFile(path.join(dir, "src/lib/icons/brand/index.ts"), "utf8");
    expect(index).not.toContain("wide-logo");
  });

  it("removes scripts, event handlers and outside references, and says which files it cleaned", async () => {
    const dir = await setUp();
    await brandIcons(dir, files);
    const run = await kolam(["icons", "add-pack", "./brand-icons", "--name", "brand"], {
      cwd: dir,
    });
    expect(run.stdout).toMatch(/! Cleaned "tracker\.svg": removed .*a script/);
    expect(run.stdout).not.toContain('Cleaned "Rocket Launch.svg"');
    const tracker = await readFile(path.join(dir, "src/lib/icons/brand/tracker.tsx"), "utf8");
    expect(tracker).not.toMatch(/script|alert|onClick|onclick|example\.com|<image/);
    expect(tracker).toContain('<use href="#a" />');
    expect(tracker).toContain('style={{ fill: "currentColor" }}');
  });

  it("records the pack in kolam.json with Lucide as the fallback", async () => {
    const dir = await setUp();
    await brandIcons(dir, files);
    await kolam(["icons", "add-pack", "./brand-icons", "--name", "brand"], { cwd: dir });
    const config = await readJson(path.join(dir, "kolam.json"));
    expect(config.iconLibrary).toBe("custom");
    expect(config.customIconPack).toEqual({
      name: "brand",
      dir: "./brand-icons",
      fallback: "lucide",
    });
  });

  it("uses --fallback for the names the pack lacks, and the check names them", async () => {
    const dir = await setUp();
    await brandIcons(dir, files);
    const run = await kolam(
      ["icons", "add-pack", "./brand-icons", "--name", "brand", "--fallback", "tabler"],
      { cwd: dir },
    );
    expect(run.exitCode).toBe(0);
    expect(run.installs).toEqual(["npm install @kolamui/icons @tabler/icons-react"]);
    const index = await readFile(path.join(dir, "src/lib/icons/brand/index.ts"), "utf8");
    expect(index).toContain('import { tabler } from "@kolamui/icons/tabler";');
    await writePage(dir);
    const check = await kolam(["icons", "check"], { cwd: dir });
    expect(check.stdout).toContain(`! "sparkles" isn't in brand. Using Tabler for it.`);
  });

  it("points the icon file at the custom pack", async () => {
    const server = await registry([await iconItem()]);
    const dir = await setUp();
    await brandIcons(dir, files);
    expect(
      (await kolam(["add", "icon"], { cwd: dir, env: { KOLAM_REGISTRY_URL: server.url } }))
        .exitCode,
    ).toBe(0);
    await kolam(["icons", "add-pack", "./brand-icons", "--name", "brand"], { cwd: dir });
    expect(await iconFile(dir)).toContain('import { pack } from "@/lib/icons/brand";');
  });

  it("changes only the edited icon's file when run again", async () => {
    const dir = await setUp();
    await brandIcons(dir, files);
    await kolam(["icons", "add-pack", "./brand-icons", "--name", "brand"], { cwd: dir });
    await brandIcons(dir, { "tracker.svg": svg('<path d="M3 3h18"/>') });
    const run = await kolam(["icons", "add-pack", "./brand-icons", "--name", "brand", "--json"], {
      cwd: dir,
    });
    expect(run.exitCode).toBe(0);
    const { result } = JSON.parse(run.stdout);
    expect(result.written).toEqual(["src/lib/icons/brand/tracker.tsx"]);
    expect(result.unchanged).toBe(2);
  });

  it("stops with an error naming both files when two map to the same name", async () => {
    const dir = await setUp();
    await brandIcons(dir, {
      "Rocket Launch.svg": svg('<path d="M4 20L20 4"/>'),
      "rocket-launch.svg": svg('<path d="M4 4L20 20"/>'),
    });
    const run = await kolam(["icons", "add-pack", "./brand-icons", "--name", "brand"], {
      cwd: dir,
    });
    expect(run.exitCode).toBe(1);
    expect(run.stdout).toContain(
      '"Rocket Launch.svg" and "rocket-launch.svg" both become the icon "rocket-launch"',
    );
    expect((await readJson(path.join(dir, "kolam.json"))).iconLibrary).toBeUndefined();
  });
});
