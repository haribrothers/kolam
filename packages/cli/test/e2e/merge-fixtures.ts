import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { kolam, project, registry, type TestItem } from "./support";

export const file = "src/components/ui/button.tsx";
const lines = (...l: string[]) => `${l.join("\n")}\n`;

export const v130 = lines(
  "// Button",
  'export const variant = "default";',
  'export const brand = "none";',
  'export const size = "h-9";',
  'export const radius = "md";',
  "export const done = true;",
);

const sections = [
  { label: "Variants", from: 2, to: 3 },
  { label: "Sizes", from: 4, to: 4 },
];

export const button = (version: string, content: string): TestItem => ({
  name: "button",
  version,
  files: { "registry/ui/button.tsx": content },
  meta: { sections },
});

/** A project with button 1.3.0 installed from a test registry. */
export async function installed() {
  const server = await registry([button("1.3.0", v130)]);
  const dir = await project("next-app");
  await writeFile(
    path.join(dir, "kolam.json"),
    JSON.stringify({ tailwind: { css: "src/app/globals.css" } }),
  );
  const env = { KOLAM_REGISTRY_URL: server.url };
  const run = await kolam(["add", "button"], { cwd: dir, env });
  if (run.exitCode !== 0) throw new Error(run.stdout + run.stderr);
  return {
    server,
    dir,
    env,
    read: () => readFile(path.join(dir, file), "utf8"),
    edit: async (from: string, to: string) => {
      const current = await readFile(path.join(dir, file), "utf8");
      await writeFile(path.join(dir, file), current.replace(from, to));
    },
  };
}

/** 1.4.0 moves the size to a token; with `variant` it also changes the variant line. */
export const v140 = (variant = false) =>
  v130
    .replace('size = "h-9"', 'size = "h-control-md"')
    .replace(variant ? 'variant = "default"' : "\u0000", 'variant = "primary"');
