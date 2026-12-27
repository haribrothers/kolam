import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, kolam, project, readJson, registry, type TestItem } from "./support";

afterEach(cleanup);

const exists = (file: string) =>
  stat(file).then(
    () => true,
    () => false,
  );

const items: TestItem[] = [
  {
    name: "button-spinner",
    files: {
      "registry/ui/button-spinner.tsx": "export function ButtonSpinner() { return null; }\n",
    },
  },
  {
    name: "button",
    uses: ["button-spinner"],
    packages: ["clsx"],
    primitives: ["base-ui", "radix"],
    primitivePackages: { "base-ui": ["@floating-ui/react"], radix: ["@radix-ui/react-slot"] },
    files: {
      "registry/ui/button.tsx":
        'import { ButtonSpinner } from "@/components/ui/button-spinner";\nimport { cn } from "@/lib/utils";\nexport function Button() { return ButtonSpinner(); }\n',
    },
    radixFiles: { "registry/radix/button.tsx": "export function Button() { return null; }\n" },
  },
  {
    name: "dialog",
    uses: ["button"],
    primitives: ["base-ui"],
    files: { "registry/ui/dialog.tsx": "export function Dialog() { return null; }\n" },
  },
];

async function setUp(extra: Record<string, unknown> = {}) {
  const dir = await project("next-app");
  await writeFile(
    path.join(dir, "kolam.json"),
    JSON.stringify({ tailwind: { css: "src/app/globals.css" }, rsc: true, ...extra }),
  );
  return dir;
}

describe("kolam add installs items and their dependencies", () => {
  it("installs what an item uses first, once, and records everything in kolam.lock", async () => {
    const server = await registry(items);
    const dir = await setUp();
    const run = await kolam(["add", "dialog", "button"], {
      cwd: dir,
      env: { KOLAM_REGISTRY_URL: server.url },
    });
    expect(run.exitCode).toBe(0);
    expect(run.stdout).toContain("✔ dialog — 1 file");
    expect(run.stdout).toContain("✔ button — 1 file, plus button-spinner (needed by button 1.0.0)");
    for (const name of ["dialog", "button", "button-spinner"]) {
      expect(await exists(path.join(dir, `src/components/ui/${name}.tsx`))).toBe(true);
    }
    const lock = await readJson(path.join(dir, "kolam.lock"));
    expect(Object.keys(lock.items).sort()).toEqual(["button", "button-spinner", "dialog"]);
    expect(lock.items.button).toEqual({
      version: "1.0.0",
      registry: "kolam",
      status: "stable",
      primitives: "base-ui",
      source: server.url,
      uses: ["button-spinner"],
      packages: ["@floating-ui/react", "clsx"],
      files: { "src/components/ui/button.tsx": expect.stringMatching(/^sha256-/) },
    });
    expect(server.requests.filter((r) => r.path === "/r/button.json")).toHaveLength(1);
  });

  it("installs Kolam items' npm packages once at the end, only the project's primitive", async () => {
    const server = await registry(items);
    const run = await kolam(["add", "button"], {
      cwd: await setUp(),
      env: { KOLAM_REGISTRY_URL: server.url },
    });
    expect(run.installs).toEqual(["npm install @floating-ui/react clsx"]);
  });

  it("installs the version an item names, and leaves one the project already has", async () => {
    const server = await registry([
      {
        name: "grid",
        packages: ["date-fns@^4", "clsx@^2"],
        files: { "registry/ui/grid.tsx": "export const grid = 1;\n" },
      },
    ]);
    const dir = await setUp();
    const file = path.join(dir, "package.json");
    const pkg = await readJson(file);
    await writeFile(
      file,
      JSON.stringify({ ...pkg, dependencies: { ...pkg.dependencies, clsx: "^1.2.1" } }),
    );
    const run = await kolam(["add", "grid"], { cwd: dir, env: { KOLAM_REGISTRY_URL: server.url } });
    expect(run.installs).toEqual(["npm install date-fns@^4"]);
  });

  it("asks before installing another registry's packages, and needs --allow-packages under --yes", async () => {
    const acme = await registry([
      {
        name: "data-card",
        packages: ["date-fns"],
        files: { "registry/ui/data-card.tsx": "export const a = 1;\n" },
      },
    ]);
    const config = { registries: { "@acme": `${acme.url}/{name}.json` } };
    const refused = await kolam(["add", "@acme/data-card", "--yes"], { cwd: await setUp(config) });
    expect(refused.exitCode).toBe(1);
    expect(refused.stdout).toContain(
      "@acme/data-card wants to install npm packages: date-fns. Run without --yes to review them, or pass --allow-packages.",
    );
    const dir = await setUp(config);
    const allowed = await kolam(["add", "@acme/data-card", "--yes", "--allow-packages"], {
      cwd: dir,
    });
    expect(allowed.exitCode).toBe(0);
    expect(allowed.installs).toEqual(["npm install date-fns"]);
    expect((await readJson(path.join(dir, "kolam.lock"))).items["@acme/data-card"].registry).toBe(
      "@acme",
    );
  });

  it("refuses a file that would land outside the project", async () => {
    const server = await registry(items);
    server.tamper("dialog", (item) => {
      const [file] = item.files as { path: string }[];
      if (file) file.path = "../../../../../.bashrc";
    });
    const dir = await setUp();
    const run = await kolam(["add", "dialog"], {
      cwd: dir,
      env: { KOLAM_REGISTRY_URL: server.url },
    });
    expect(run.exitCode).toBe(1);
    expect(run.stdout).toContain(
      "dialog tries to write outside your project (../../../../../.bashrc). Nothing was written.",
    );
    expect(await exists(path.join(dir, "kolam.lock"))).toBe(false);
  });

  it("refuses a file whose sha256 doesn't match", async () => {
    const server = await registry(items);
    server.tamper("dialog", (item) => {
      const [file] = item.files as { content: string }[];
      if (file) file.content += "// changed\n";
    });
    const run = await kolam(["add", "dialog"], {
      cwd: await setUp(),
      env: { KOLAM_REGISTRY_URL: server.url },
    });
    expect(run.exitCode).toBe(1);
    expect(run.stdout).toMatch(/dialog failed its integrity check/);
  });

  it("never silently overwrites a file it didn't install", async () => {
    const server = await registry(items);
    const dir = await setUp();
    await mkdir(path.join(dir, "src/components/ui"), { recursive: true });
    await writeFile(path.join(dir, "src/components/ui/button-spinner.tsx"), "// mine\n");
    const run = await kolam(["add", "button-spinner", "--yes"], {
      cwd: dir,
      env: { KOLAM_REGISTRY_URL: server.url },
    });
    expect(run.exitCode).toBe(2);
    expect(run.stdout).toMatch(/1 conflict needs a choice/);
    expect(await readFile(path.join(dir, "src/components/ui/button-spinner.tsx"), "utf8")).toBe(
      "// mine\n",
    );
  });

  it("refuses two items from different registries that write the same file", async () => {
    const server = await registry(items);
    const acme = await registry([{ ...items[0], name: "button-spinner" } as TestItem]);
    const dir = await setUp({ registries: { "@acme": `${acme.url}/{name}.json` } });
    await kolam(["add", "button-spinner"], { cwd: dir, env: { KOLAM_REGISTRY_URL: server.url } });
    const run = await kolam(["add", "@acme/button-spinner"], { cwd: dir });
    expect(run.exitCode).toBe(1);
    expect(run.stdout).toContain(
      "@acme/button-spinner and button-spinner both write src/components/ui/button-spinner.tsx. Set a different aliases.ui for one of them or remove the other first.",
    );
  });

  it("rewrites imports to the project's aliases", async () => {
    const server = await registry(items);
    const dir = await setUp({ aliases: { ui: "~/ui", lib: "~/lib" } });
    const tsconfig = await readJson(path.join(dir, "tsconfig.json"));
    tsconfig.compilerOptions.paths = { "~/*": ["./src/*"] };
    await writeFile(path.join(dir, "tsconfig.json"), JSON.stringify(tsconfig));
    await kolam(["add", "button"], { cwd: dir, env: { KOLAM_REGISTRY_URL: server.url } });
    const source = await readFile(path.join(dir, "src/ui/button.tsx"), "utf8");
    expect(source).toContain('from "~/ui/button-spinner"');
    expect(source).toContain('from "~/lib/utils"');
  });

  it("changes nothing with --dry-run", async () => {
    const server = await registry(items);
    const dir = await setUp();
    const run = await kolam(["add", "dialog", "--dry-run"], {
      cwd: dir,
      env: { KOLAM_REGISTRY_URL: server.url },
    });
    expect(run.exitCode).toBe(0);
    expect(run.stdout).toContain("src/components/ui/dialog.tsx  would write");
    expect(run.stdout).toContain("npm packages: @floating-ui/react, clsx");
    expect(await exists(path.join(dir, "src/components/ui"))).toBe(false);
    expect(run.installs).toEqual([]);
  });

  it("installs the Base UI file of an item without a Radix variant and says so", async () => {
    const server = await registry(items);
    const dir = await setUp({ primitives: "radix" });
    const run = await kolam(["add", "dialog"], {
      cwd: dir,
      env: { KOLAM_REGISTRY_URL: server.url },
    });
    expect(run.exitCode).toBe(0);
    expect(run.stdout).toContain(
      "! dialog has no Radix variant, so its Base UI file was installed.",
    );
    const lock = await readJson(path.join(dir, "kolam.lock"));
    expect(lock.items.dialog.primitives).toBe("base-ui");
    expect(lock.items.button.primitives).toBe("radix");
  });

  it("reads a scoped registry's header from the environment and never writes it", async () => {
    const acme = await registry([items[0] as TestItem], { token: "acme-secret" });
    const config = {
      registries: {
        "@acme": {
          url: `${acme.url}/{name}.json`,
          // A literal ${…}: kolam.json names environment variables this way.
          headers: { Authorization: `Bearer ${"$"}{ACME_TOKEN}` },
        },
      },
    };
    const missing = await kolam(["add", "@acme/button-spinner"], { cwd: await setUp(config) });
    expect(missing.exitCode).toBe(1);
    expect(missing.stdout).toContain(
      `registries.@acme uses ${"$"}{ACME_TOKEN}, which isn't set in the environment.`,
    );
    const dir = await setUp(config);
    const run = await kolam(["add", "@acme/button-spinner"], {
      cwd: dir,
      env: { ACME_TOKEN: "acme-secret" },
    });
    expect(run.exitCode).toBe(0);
    expect(await readFile(path.join(dir, "kolam.lock"), "utf8")).not.toContain("acme-secret");
    expect(run.stdout + run.stderr).not.toContain("acme-secret");
  });
});
