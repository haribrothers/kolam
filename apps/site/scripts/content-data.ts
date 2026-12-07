// Records the approved showcase entries (content/showcase/*.json) in a module the site imports, so
// the showcase page and the footer read them without touching files at runtime. Fails, naming the
// file, on an entry that isn't valid or whose screenshot is missing. Runs before Next.js.
import { access, mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { type ShowcaseEntry, showcaseEntrySchema, sortShowcase } from "../src/lib/showcase.ts";

const siteRoot = fileURLToPath(new URL("../", import.meta.url));

export const contentDataFile = path.join(siteRoot, ".generated/content.json");

/** Every entry in `<root>/content/showcase`, by name. Throws with the file and what is wrong. */
export async function readShowcaseEntries(root: string): Promise<ShowcaseEntry[]> {
  const folder = path.join(root, "content/showcase");
  let files: string[];
  try {
    files = (await readdir(folder)).filter((file) => file.endsWith(".json")).sort();
  } catch {
    return [];
  }
  const entries: ShowcaseEntry[] = [];
  for (const file of files) {
    const shown = `content/showcase/${file}`;
    let data: unknown;
    try {
      data = JSON.parse(await readFile(path.join(folder, file), "utf8"));
    } catch (error) {
      throw new Error(`${shown} isn't valid JSON: ${(error as Error).message}`);
    }
    const parsed = showcaseEntrySchema.safeParse(data);
    if (!parsed.success) {
      const issues = parsed.error.issues
        .map((issue) => `${issue.path.join(".") || "entry"} ${issue.message}`)
        .join("; ");
      throw new Error(`${shown}: ${issues}`);
    }
    if (parsed.data.image.startsWith("/")) {
      try {
        await access(path.join(root, "public", parsed.data.image));
      } catch {
        throw new Error(`${shown}: the screenshot public${parsed.data.image} doesn't exist`);
      }
    }
    entries.push(parsed.data);
  }
  return sortShowcase(entries);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  try {
    const showcase = await readShowcaseEntries(siteRoot);
    await mkdir(path.dirname(contentDataFile), { recursive: true });
    await writeFile(contentDataFile, `${JSON.stringify({ showcase })}\n`);
    console.log(
      `✔ ${showcase.length} showcase ${showcase.length === 1 ? "entry" : "entries"} recorded`,
    );
  } catch (error) {
    console.error(`✖ ${(error as Error).message}`);
    process.exit(1);
  }
}
