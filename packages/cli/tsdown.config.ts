import { cp, mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { defineConfig } from "tsdown";

const skill = fileURLToPath(new URL("../../skills/kolam/", import.meta.url));
const dist = fileURLToPath(new URL("./dist/", import.meta.url));
const out = `${dist}skill/`;

export default defineConfig({
  entry: ["src/bin.ts", "src/reference.ts"],
  format: "esm",
  platform: "node",
  dts: false,
  clean: true,
  fixedExtension: false,
  hooks: {
    "build:done": async () => {
      // The agent skill ships inside the CLI, so `kolam init` and `kolam add skill` write the
      // skill of the same version without a network request. Its evals stay in the repository.
      await mkdir(out, { recursive: true });
      await cp(`${skill}SKILL.md`, `${out}SKILL.md`);
      await cp(`${skill}references`, `${out}references`, { recursive: true });
      // Every command, flag and MCP tool as data (kolamui/reference.json), read from the built
      // CLI's own definitions so documentation generated from it can't drift.
      const { cliReference } = (await import(
        `${pathToFileURL(`${dist}reference.js`).href}?t=${Date.now()}`
      )) as typeof import("./src/reference");
      await writeFile(
        `${dist}reference.json`,
        `${JSON.stringify(await cliReference(), null, 2)}\n`,
      );
    },
  },
});
