import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { type RegistryItem, registryItem } from "@kolamui/schema";
import { readPublished, recordPublished, unrecorded, versionProblems } from "./published.ts";

// Looks after item versions, from the public registry `pnpm registry:build` made:
//
// check           fails when an item changed since its version was published
// bump            gives those items their next patch version
// record          keeps a copy of every version that isn't kept yet, just before a release
// check-recorded  fails when a version isn't kept, so the site never serves one we can't merge with

const repoRoot = fileURLToPath(new URL("../../../", import.meta.url));
const built = path.join(repoRoot, "apps/site/public/r");
const command = process.argv[2];

/** The first ten of a long list, and how many more there are. */
const few = (lines: string[]) =>
  lines.length > 10 ? [...lines.slice(0, 10), `… and ${lines.length - 10} more`] : lines;

const fail = (lines: string[]) => {
  for (const line of lines) console.error(line);
  process.exit(1);
};

async function readBuilt(): Promise<RegistryItem[]> {
  const files = (await readdir(built).catch(() => [])).filter(
    (file) => file.endsWith(".json") && file !== "index.json",
  );
  if (files.length === 0) fail(["✖ No registry files found. Run pnpm registry:build first."]);
  return Promise.all(
    files.map(async (file) =>
      registryItem.parse(JSON.parse(await readFile(path.join(built, file), "utf8"))),
    ),
  );
}

/** Writes an item's next patch version into its item.json. */
async function bump(name: string): Promise<string> {
  for (const folder of ["src", "effects", "blocks", "templates", "lib"]) {
    const file = path.join(repoRoot, "packages/ui", folder, name, "item.json");
    const source = await readFile(file, "utf8").catch(() => undefined);
    if (source === undefined) continue;
    let next = "";
    const changed = source.replace(
      /("version": ")(\d+)\.(\d+)\.(\d+)(")/,
      (_all, open, major, minor, patch, close) => {
        next = `${major}.${minor}.${Number(patch) + 1}`;
        return `${open}${next}${close}`;
      },
    );
    await writeFile(file, changed);
    return next;
  }
  throw new Error(`${name} has no item.json in packages/ui.`);
}

const items = await readBuilt();
const published = await readPublished();
const problems = versionProblems(items, published);
const missing = unrecorded(items, published);

if (command === "bump") {
  for (const { name, version } of problems)
    console.log(`✔ ${name} ${version} → ${await bump(name)}`);
  if (problems.length === 0) console.log("✔ Every changed item already has a new version");
} else if (command === "check" || command === "record" || command === "check-recorded") {
  if (problems.length > 0) {
    fail([
      ...few(problems.map(({ message }) => `✖ ${message}`)),
      "People who have these items would not be offered the change. Run pnpm registry:versions bump.",
    ]);
  }
  if (command === "record") {
    await recordPublished(missing);
    console.log(`✔ Recorded ${missing.length} item versions`);
  } else if (command === "check-recorded" && missing.length > 0) {
    fail([
      ...few(missing.map(({ name, version }) => `✖ ${name} ${version} isn't recorded.`)),
      "Run pnpm registry:versions record and commit the files before a release.",
    ]);
  } else {
    console.log(`✔ ${items.length} items have the right version`);
  }
} else {
  fail(["Usage: pnpm registry:versions check|bump|record|check-recorded"]);
}
