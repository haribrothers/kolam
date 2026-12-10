// @vitest-environment node
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("../", import.meta.url));
const packImport =
  /from\s+["'](?:lucide-react|@phosphor-icons\/react|@tabler\/icons-react|@heroicons\/react|@remixicon\/react|@hugeicons\/[a-z-]+)(?:\/[^"']*)?["']/;

async function sourceFiles(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    if (entry.name === "node_modules" || entry.name.startsWith(".")) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await sourceFiles(full)));
    else if (/\.[jt]sx?$/.test(entry.name)) files.push(full);
  }
  return files;
}

describe("US-ICN-04 icon packs", () => {
  it("no Kolam component imports an icon pack directly; icons come through @kolamui/icons", async () => {
    const offenders: string[] = [];
    for (const folder of ["src", "lib", "effects"]) {
      for (const file of await sourceFiles(path.join(root, folder))) {
        if (packImport.test(await readFile(file, "utf8")))
          offenders.push(path.relative(root, file));
      }
    }
    expect(offenders).toEqual([]);
  });
});
