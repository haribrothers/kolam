import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import fc from "fast-check";
import { afterEach, describe, expect, it } from "vitest";
import { button, file, installed } from "./merge-fixtures";
import { cleanup, kolam } from "./support";

afterEach(cleanup);

const lines = fc.array(fc.stringMatching(/^[a-z]{1,8}$/), { minLength: 1, maxLength: 6 });

describe("kolam add never loses local edits", () => {
  it("backs up an edited file before every write, and restore brings it back byte for byte", async () => {
    await fc.assert(
      fc.asyncProperty(
        lines,
        lines,
        fc.constantFrom("yours", "registry"),
        async (mine, theirs, prefer) => {
          const p = await installed();
          const target = path.join(p.dir, file);
          const edited = `${await readFile(target, "utf8")}${mine.map((l) => `// ${l}`).join("\n")}\n`;
          await writeFile(target, edited);
          await p.server.publish([button("1.4.0", `${theirs.map((l) => `// ${l}`).join("\n")}\n`)]);

          const run = await kolam(["add", "button", "--yes", "--prefer", prefer], {
            cwd: p.dir,
            env: p.env,
          });
          expect(run.exitCode).toBe(0);
          const restore = await kolam(["restore"], { cwd: p.dir });
          expect(restore.exitCode).toBe(0);
          expect(await readFile(target, "utf8")).toBe(edited);
          await cleanup();
        },
      ),
      { numRuns: 6 },
    );
  }, 180_000);
});
