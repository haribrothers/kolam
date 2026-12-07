import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { kolamPieces } from "./authoring";
import { cleanup, kolam, project, readJson, registry } from "./support";

afterEach(cleanup);

const exists = (file: string) =>
  stat(file).then(
    () => true,
    () => false,
  );

describe("US-CLI-16", () => {
  it("creates acme-ui with 11 files, installs dependencies and says what to run next", async () => {
    const kolamRegistry = await registry(kolamPieces);
    const parent = await project({});
    const run = await kolam(["registry", "init", "--yes", "--namespace", "@acme"], {
      cwd: parent,
      env: { KOLAM_REGISTRY_URL: kolamRegistry.url },
    });
    expect(run.exitCode).toBe(0);
    const lines = run.stdout.split("\n");
    expect(lines).toContain("✔ Created acme-ui with 11 files");
    expect(lines).toContain("✔ Installed dependencies");
    expect(lines).toContain("Next: cd acme-ui && npx kolamui dev");
    expect(lines.indexOf("✔ Created acme-ui with 11 files")).toBeLessThan(
      lines.indexOf("✔ Installed dependencies"),
    );
    expect(run.installs.some((line) => /^(npm|pnpm|yarn|bun) install$/.test(line))).toBe(true);
  });

  it("writes the registry files, adds card and badge with kolam add, and keeps Kolam a dependency", async () => {
    const kolamRegistry = await registry(kolamPieces);
    const parent = await project({});
    await kolam(["registry", "init", "--yes", "--namespace", "@acme"], {
      cwd: parent,
      env: { KOLAM_REGISTRY_URL: kolamRegistry.url },
    });
    const dir = path.join(parent, "acme-ui");
    for (const file of [
      "kolam-registry.json",
      "kolam.json",
      "registry/ui/data-card.tsx",
      "registry/hooks/use-count-up.ts",
      "previews/data-card.preview.tsx",
      "docs/data-card.mdx",
      "components/ui/card.tsx",
      "components/ui/badge.tsx",
      "package.json",
    ]) {
      expect(await exists(path.join(dir, file)), file).toBe(true);
    }
    const pkg = await readJson(path.join(dir, "package.json"));
    expect(pkg.devDependencies.kolamui).toMatch(/^\^/);
    expect(JSON.stringify(pkg)).not.toContain("@kolamui/ui");
    const lock = await readJson(path.join(dir, "kolam.lock"));
    expect(Object.keys(lock.items).sort()).toEqual(["badge", "card"]);
    const manifest = await readJson(path.join(dir, "kolam-registry.json"));
    expect(manifest.name).toBe("acme");
    expect(manifest.items.find((i: { name: string }) => i.name === "data-card")).toMatchObject({
      primitives: ["base-ui", "radix"],
      uses: ["card", "badge", "use-count-up"],
    });
    expect((await readJson(path.join(dir, "kolam.json"))).iconLibrary).toBe("lucide");
  });

  it("refuses a namespace that isn't @ and kebab-case, naming the flag", async () => {
    const run = await kolam(["registry", "init", "--yes", "--namespace", "Acme"], {
      cwd: await project({}),
    });
    expect(run.exitCode).toBe(1);
    expect(run.stdout).toContain(
      "--namespace: Use @ and lowercase words joined by hyphens, such as @acme.",
    );
  });

  it("derives the namespace from a kebab-case folder under --yes, and asks for it otherwise", async () => {
    const kolamRegistry = await registry(kolamPieces);
    const parent = await project({});
    const named = path.join(parent, "globex");
    await mkdir(named);
    const run = await kolam(["registry", "init", "--yes"], {
      cwd: named,
      env: { KOLAM_REGISTRY_URL: kolamRegistry.url },
    });
    expect(run.exitCode).toBe(0);
    expect(run.stdout).toContain("✔ Created globex-ui with 11 files");
    expect((await readJson(path.join(named, "globex-ui/kolam-registry.json"))).name).toBe("globex");

    const odd = path.join(parent, "My Folder");
    await mkdir(odd);
    const refused = await kolam(["registry", "init", "--yes"], { cwd: odd });
    expect(refused.exitCode).toBe(1);
    expect(refused.stdout).toContain("Pass --namespace, such as --namespace @acme.");
  });

  it("asks before writing into a folder that isn't empty, and never under --yes", async () => {
    const parent = await project({});
    await mkdir(path.join(parent, "acme-ui"));
    await writeFile(path.join(parent, "acme-ui", "notes.txt"), "mine\n");
    const run = await kolam(["registry", "init", "--yes", "--namespace", "@acme"], {
      cwd: parent,
      env: { KOLAM_REGISTRY_URL: "http://127.0.0.1:9/r" },
    });
    expect(run.exitCode).toBe(1);
    expect(run.stdout).toContain(
      "acme-ui isn't empty. Run without --yes to add the starter to it, or pick an empty folder.",
    );
    expect(await readFile(path.join(parent, "acme-ui", "notes.txt"), "utf8")).toBe("mine\n");
    expect(await exists(path.join(parent, "acme-ui", "kolam-registry.json"))).toBe(false);
  });
});
