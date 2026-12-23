import { cp, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { routesFile } from "@kolamui/registry";

export type StarterFramework = "next" | "vite";

export const starterFrameworks: { value: StarterFramework; label: string }[] = [
  { value: "next", label: "Next.js (App Router)" },
  { value: "vite", label: "Vite + React Router" },
];

const folders: Record<StarterFramework, string> = { next: "next-app", vite: "vite-app" };
/** The files of each starter's own front page, which a template's front page takes the place of. */
const frontPage: Record<StarterFramework, string[]> = {
  next: ["src/app/page.tsx"],
  vite: [routesFile, "src/pages/home.tsx"],
};
/** What building or running a starter in the repository leaves in its folder. */
const leftovers = new Set(["node_modules", ".next", ".turbo", "dist", "next-env.d.ts"]);

/** The starters shipped with this CLI, or the repository's own when it runs from source. */
async function startersFolder(): Promise<string> {
  for (const url of ["./starters/", "../../../templates/"]) {
    const dir = fileURLToPath(new URL(url, import.meta.url));
    if (await stat(path.join(dir, folders.next, "package.json")).catch(() => null)) return dir;
  }
  throw new Error("The starter apps are missing from this installation of the CLI.");
}

/** Copies a starter into a folder. npm leaves `.gitignore` out of packages, so it ships as `gitignore`. */
export async function copyStarter(framework: StarterFramework, to: string): Promise<void> {
  const from = path.join(await startersFolder(), folders[framework]);
  await cp(from, to, {
    recursive: true,
    filter: (source) =>
      !path
        .relative(from, source)
        .split(path.sep)
        .some((part) => leftovers.has(part)),
  });
  await rename(path.join(to, "gitignore"), path.join(to, ".gitignore")).catch(() => {});
}

/** Takes the starter's own front page out, for a template that brings one. */
export async function removeFrontPage(framework: StarterFramework, root: string): Promise<void> {
  for (const file of frontPage[framework]) await rm(path.join(root, file), { force: true });
}

/** Names the app's package after the folder it is made in. */
export async function namePackage(root: string, folder: string): Promise<void> {
  const name = path
    .basename(folder)
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/^[._-]+|[._-]+$/g, "");
  if (!name) return;
  const file = path.join(root, "package.json");
  const pkg = JSON.parse(await readFile(file, "utf8"));
  await writeFile(file, `${JSON.stringify({ ...pkg, name }, null, 2)}\n`);
}
