import { cp, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { defineConfig } from "tsdown";

const skill = fileURLToPath(new URL("../../skills/kolam/", import.meta.url));
const out = fileURLToPath(new URL("./dist/skill/", import.meta.url));

export default defineConfig({
  entry: ["src/bin.ts"],
  format: "esm",
  platform: "node",
  dts: false,
  clean: true,
  fixedExtension: false,
  hooks: {
    // The agent skill ships inside the CLI, so `kolam init` and `kolam add skill` write the skill
    // of the same version without a network request. Its evals stay in the repository.
    "build:done": async () => {
      await mkdir(out, { recursive: true });
      await cp(`${skill}SKILL.md`, `${out}SKILL.md`);
      await cp(`${skill}references`, `${out}references`, { recursive: true });
    },
  },
});
