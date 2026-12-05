import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { mentionsForbidden, readAllowedNames, scanDirectory } from "../release/scan.mjs";

const pattern = "Acme|Secret-Notes|[Ss]igned-[Oo]ff-[Bb]y";
const dirs: string[] = [];
async function scratch() {
  const dir = await mkdtemp(path.join(tmpdir(), "kolam-scan-test-"));
  dirs.push(dir);
  return dir;
}
afterEach(async () => {
  for (const dir of dirs.splice(0)) await rm(dir, { recursive: true, force: true });
});

describe("release tarball scan", () => {
  it("ignores an allowed product name and nothing else", () => {
    const allowed = ["Acme Tool"];
    expect(mentionsForbidden('{ id: "acme-tool", label: "Acme Tool" }', pattern, allowed)).toBe(
      false,
    );
    expect(mentionsForbidden("Built with Acme", pattern, allowed)).toBe(true);
    expect(mentionsForbidden("Acme Tool and Acme Cloud", pattern, allowed)).toBe(true);
    expect(mentionsForbidden("see Secret-Notes", pattern, allowed)).toBe(true);
  });

  it("reads allowed names, leaving out notes and blank lines", async () => {
    const dir = await scratch();
    const file = path.join(dir, "names.txt");
    await writeFile(file, "# a note\n\nAcme Tool\r\n  Other Tool  \n");
    expect(await readAllowedNames(file)).toEqual(["Acme Tool", "Other Tool"]);
  });

  it("lists the files that still mention a forbidden name", async () => {
    const dir = await scratch();
    await mkdir(path.join(dir, "package/dist"), { recursive: true });
    await writeFile(path.join(dir, "package/dist/bin.js"), 'label: "Acme Tool"');
    await writeFile(path.join(dir, "package/README.md"), "Signed-off-by: someone");
    expect(await scanDirectory(dir, pattern, ["Acme Tool"])).toEqual(["package/README.md"]);
  });

  it("the product names file lists only exact strings, with no patterns", async () => {
    const names = await readAllowedNames(
      path.join(import.meta.dirname, "../release/product-ai-names.txt"),
    );
    expect(names.length).toBeGreaterThan(0);
    for (const name of names) expect(name).not.toMatch(/[|*+?()[\]{}\\^$]/);
  });
});
