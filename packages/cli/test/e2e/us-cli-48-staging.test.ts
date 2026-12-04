import { writeFile } from "node:fs/promises";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, kolam, project, readJson, registry } from "./support";

afterEach(cleanup);

const item = {
  name: "dialog",
  status: "internal" as const,
  version: "0.1.0",
  files: { "registry/ui/dialog.tsx": "export const a = 1;\n" },
};

async function setUp() {
  const dir = await project("next-app");
  await writeFile(
    path.join(dir, "kolam.json"),
    JSON.stringify({ tailwind: { css: "src/app/globals.css" } }),
  );
  return dir;
}

describe("the CLI against the staging registry", () => {
  it("sends the token, installs internal items, warns about the override and records the source", async () => {
    const server = await registry([item], { token: "tester-token" });
    const dir = await setUp();
    const run = await kolam(["add", "dialog"], {
      cwd: dir,
      env: { KOLAM_REGISTRY_URL: server.url, KOLAM_REGISTRY_TOKEN: "tester-token" },
    });
    expect(run.exitCode).toBe(0);
    expect(run.stdout.split("\n")[0]).toBe(`! Using the registry at ${server.url}`);
    expect(server.requests[0]?.authorization).toBe("Bearer tester-token");
    const lock = await readJson(path.join(dir, "kolam.lock"));
    expect(lock.items.dialog).toMatchObject({
      registry: "kolam",
      source: server.url,
      status: "internal",
    });
  });

  it("exits 3 and asks for the token when the registry needs one", async () => {
    const server = await registry([item], { token: "tester-token" });
    const run = await kolam(["add", "dialog"], {
      cwd: await setUp(),
      env: { KOLAM_REGISTRY_URL: server.url },
    });
    expect(run.exitCode).toBe(3);
    expect(run.stdout).toContain(
      `✖ The registry at ${server.url} needs a token. Set KOLAM_REGISTRY_TOKEN.`,
    );
  });

  it("lets --registry win over KOLAM_REGISTRY_URL", async () => {
    const used = await registry([item]);
    const ignored = await registry([item]);
    const run = await kolam(["add", "dialog", "--registry", used.url], {
      cwd: await setUp(),
      env: { KOLAM_REGISTRY_URL: ignored.url },
    });
    expect(run.exitCode).toBe(0);
    expect(used.requests).toHaveLength(1);
    expect(ignored.requests).toHaveLength(0);
  });

  it("prints each request and its timing with --verbose, never header values", async () => {
    const server = await registry([item], { token: "tester-token" });
    const run = await kolam(["add", "dialog", "--verbose"], {
      cwd: await setUp(),
      env: { KOLAM_REGISTRY_URL: server.url, KOLAM_REGISTRY_TOKEN: "tester-token" },
    });
    expect(run.stderr).toMatch(new RegExp(`GET ${server.url}/dialog.json 200 \\d+ms`));
    expect(run.stdout + run.stderr).not.toContain("tester-token");
  });
});

describe("kolam doctor after alpha testing", () => {
  it("says which items came from the staging registry once production is used", async () => {
    const server = await registry([item]);
    const dir = await setUp();
    await kolam(["add", "dialog"], { cwd: dir, env: { KOLAM_REGISTRY_URL: server.url } });
    const run = await kolam(["doctor"], { cwd: dir, env: { KOLAM_REGISTRY_URL: undefined } });
    expect(run.stdout).toContain("! 1 item came from the staging registry");
  });
});
