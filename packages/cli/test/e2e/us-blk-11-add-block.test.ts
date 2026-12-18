import { createHash } from "node:crypto";
import { readdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { buildSourceItems, setUp, withUses } from "./source-items";
import { cleanup, kolam, readJson, registry } from "./support";

afterEach(cleanup);
buildSourceItems();

const block = "src/components/blocks/hero-02";

const exists = (file: string) =>
  stat(file).then(
    () => true,
    () => false,
  );

async function started(env: Record<string, string> = {}) {
  const items = await withUses("hero-02");
  const server = await registry(items);
  const dir = await setUp(["@kolamui/motion"]);
  const add = (...args: string[]) =>
    kolam(["add", ...args], { cwd: dir, env: { KOLAM_REGISTRY_URL: server.url, ...env } });
  return { items, server, dir, add };
}

/** Every item's version in a project's lock. */
const versions = async (dir: string) => {
  const lock = await readJson(path.join(dir, "kolam.lock"));
  return Object.fromEntries(
    Object.entries(lock.items as Record<string, { version: string }>).map(([name, item]) => [
      name,
      item.version,
    ]),
  );
};

describe("US-BLK-11 Install a free block with kolam add", () => {
  it("installs what the block uses first, adds @kolamui/motion and writes its folder", async () => {
    const { dir, add } = await started();
    const run = await add("hero-02", "--json");
    expect(run.exitCode, run.stdout + run.stderr).toBe(0);
    const order = (JSON.parse(run.stdout).result.items as { name: string }[]).map(
      (item) => item.name,
    );
    for (const used of ["button", "badge", "avatar"]) {
      expect(order.indexOf(used), used).toBeGreaterThanOrEqual(0);
      expect(order.indexOf(used), used).toBeLessThan(order.indexOf("hero-02"));
      expect(await exists(path.join(dir, `src/components/ui/${used}.tsx`)), used).toBe(true);
    }
    expect(order.at(-1)).toBe("hero-02");
    expect((await readdir(path.join(dir, block))).sort()).toEqual([
      "hero-02.tsx",
      "sample-data.ts",
    ]);
    const source = await readFile(path.join(dir, block, "hero-02.tsx"), "utf8");
    expect(source).toContain('from "@/components/ui/button"');
    expect(source).not.toContain("../../src/");
    expect(run.installs.join(" ")).toContain("@kolamui/motion");
  }, 120_000);

  it("records the block, its version and a sha256 per file in kolam.lock", async () => {
    const { dir, add } = await started();
    expect((await add("hero-02")).exitCode).toBe(0);
    const { items } = await readJson(path.join(dir, "kolam.lock"));
    expect(items["hero-02"].version).toBe("0.1.0");
    const files = items["hero-02"].files as Record<string, unknown>;
    expect(Object.keys(files).sort()).toEqual([`${block}/hero-02.tsx`, `${block}/sample-data.ts`]);
    for (const [file, recorded] of Object.entries(files)) {
      const sha256 = createHash("sha256")
        .update(await readFile(path.join(dir, file)))
        .digest("base64");
      expect(JSON.stringify(recorded), file).toContain(`sha256-${sha256}`);
    }
  }, 120_000);

  it("leaves an installed item alone, and merges a newer version into your edits", async () => {
    const { items, server, dir, add } = await started();
    expect((await add("badge")).exitCode).toBe(0);
    const file = path.join(dir, "src/components/ui/badge.tsx");
    const edited = `// Our own note.\n${await readFile(file, "utf8")}`;
    await writeFile(file, edited);

    const first = await add("hero-02");
    expect(first.exitCode, first.stdout + first.stderr).toBe(0);
    expect(await readFile(file, "utf8")).toBe(edited);

    const badge = items.find((item) => item.name === "badge");
    if (!badge) throw new Error("hero-02 no longer uses badge");
    const newer = Object.fromEntries(
      Object.entries(badge.files).map(([name, code]) => [name, `${code}\n// From 9.0.0.\n`]),
    );
    await server.publish([{ ...badge, version: "9.0.0", files: newer }]);
    const second = await add("hero-02");
    expect(second.exitCode, second.stdout + second.stderr).toBe(0);
    const merged = await readFile(file, "utf8");
    expect(merged).toContain("// Our own note.");
    expect(merged).toContain("// From 9.0.0.");
    expect((await versions(dir)).badge).toBe("9.0.0");
  }, 120_000);

  it("writes nothing when a file's sha256 doesn't match the registry", async () => {
    const { server, dir, add } = await started();
    server.tamper("hero-02", (item) => {
      const [file] = item.files as { content: string }[];
      if (file) file.content += "// changed\n";
    });
    const run = await add("hero-02");
    expect(run.exitCode).toBe(1);
    expect(run.stdout).toContain("hero-02 failed its integrity check. Nothing was written.");
    const json = await add("hero-02", "--json");
    expect(json.exitCode).toBe(1);
    expect(json.stdout).toContain("E_INTEGRITY");
    expect(await exists(path.join(dir, "kolam.lock"))).toBe(false);
    expect(await exists(path.join(dir, "src/components/blocks"))).toBe(false);
    expect(await exists(path.join(dir, "src/components/ui/badge.tsx"))).toBe(false);
  }, 120_000);

  it("fails with E_NOT_FOUND for a block that doesn't exist", async () => {
    const { dir, add } = await started();
    const run = await add("hero-99", "--json");
    expect(run.exitCode).toBe(1);
    expect(run.stdout).toContain("E_NOT_FOUND");
    expect(await exists(path.join(dir, "kolam.lock"))).toBe(false);
  }, 120_000);

  it("lists the files it would write and changes nothing with --dry-run", async () => {
    const { dir, add } = await started();
    const run = await add("hero-02", "--dry-run");
    expect(run.exitCode).toBe(0);
    expect(run.stdout).toContain(`${block}/hero-02.tsx  would write`);
    expect(run.stdout).toContain(`${block}/sample-data.ts  would write`);
    expect(run.installs).toEqual([]);
    expect(await exists(path.join(dir, "kolam.lock"))).toBe(false);
    expect(await exists(path.join(dir, "src/components/blocks"))).toBe(false);
  }, 120_000);
});
