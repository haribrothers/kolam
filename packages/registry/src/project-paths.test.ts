import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { aliasToDirectory, readTsconfigPaths } from "./project-paths";

const made: string[] = [];
afterEach(async () => {
  for (const dir of made.splice(0)) await rm(dir, { recursive: true, force: true });
});

async function project(files: Record<string, unknown>): Promise<string> {
  const dir = await mkdtemp(path.join(tmpdir(), "kolam-paths-"));
  made.push(dir);
  for (const [file, content] of Object.entries(files)) {
    await mkdir(path.dirname(path.join(dir, file)), { recursive: true });
    await writeFile(path.join(dir, file), JSON.stringify(content));
  }
  return dir;
}

const alias = { "@/*": ["./src/*"] };

describe("US-CLI-52 Import aliases of a project", () => {
  it("reads them from the configs that tsconfig.json points to, as Vite apps have them", async () => {
    const dir = await project({
      "tsconfig.json": {
        files: [],
        references: [{ path: "./tsconfig.node.json" }, { path: "./tsconfig.app.json" }],
      },
      "tsconfig.node.json": { compilerOptions: {} },
      "tsconfig.app.json": { compilerOptions: { paths: alias } },
    });
    const paths = await readTsconfigPaths(dir);
    expect(aliasToDirectory("@/components/ui", paths)).toBe("src/components/ui");
  });

  it("prefers the paths of tsconfig.json itself", async () => {
    const dir = await project({
      "tsconfig.json": {
        compilerOptions: { baseUrl: "./web", paths: alias },
        references: [{ path: "./other" }],
      },
      "other/tsconfig.json": { compilerOptions: { paths: { "@/*": ["./lib/*"] } } },
    });
    expect(await readTsconfigPaths(dir)).toEqual({ "@/*": ["web/src/*"] });
  });

  it("reads a referenced folder's paths from that folder, and is fine with a missing one", async () => {
    const dir = await project({
      "tsconfig.json": { references: [{ path: "./gone" }, { path: "./app" }] },
      "app/tsconfig.json": { compilerOptions: { paths: alias } },
    });
    expect(await readTsconfigPaths(dir)).toEqual({ "@/*": ["app/src/*"] });
    expect(await readTsconfigPaths(path.join(dir, "gone"))).toEqual({});
  });

  it("reads them through extends, from the config they are written in", async () => {
    const dir = await project({
      "tsconfig.json": { references: [{ path: "./tsconfig.app.json" }] },
      "tsconfig.app.json": { extends: ["./config/strict.json", "./config/paths"] },
      "config/strict.json": { compilerOptions: { strict: true } },
      "config/paths.json": { compilerOptions: { paths: { "@/*": ["../src/*"] } } },
    });
    expect(await readTsconfigPaths(dir)).toEqual({ "@/*": ["src/*"] });
  });

  it("reads them from a config in a package, and keeps a config's own over an extended one's", async () => {
    const dir = await project({
      "tsconfig.json": { extends: "@acme/tsconfig" },
      "node_modules/@acme/tsconfig/tsconfig.json": {
        compilerOptions: { paths: { "~/*": ["../../../web/*"] } },
      },
      "own/tsconfig.json": { extends: "../tsconfig.json", compilerOptions: { paths: alias } },
    });
    expect(await readTsconfigPaths(dir)).toEqual({ "~/*": ["web/*"] });
    expect(await readTsconfigPaths(path.join(dir, "own"))).toEqual({ "@/*": ["src/*"] });
  });

  it("is not caught by configs that extend each other or something missing", async () => {
    const dir = await project({
      "tsconfig.json": { extends: "./b.json" },
      "b.json": { extends: ["./tsconfig.json", "@acme/nowhere"] },
    });
    expect(await readTsconfigPaths(dir)).toEqual({});
  });
});
