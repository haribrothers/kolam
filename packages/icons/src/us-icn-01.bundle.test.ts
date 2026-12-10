// @vitest-environment node
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { describe, expect, it } from "vitest";
import { iconNames } from "./data";

const root = fileURLToPath(new URL("..", import.meta.url));

/** Bundles a one-line app against the package and counts the Lucide drawings in it. */
async function drawingsBundled(source: string): Promise<number> {
  const dir = await mkdtemp(path.join(tmpdir(), "kolam-icons-"));
  try {
    const entry = path.join(dir, "app.js");
    await writeFile(entry, source);
    const result = await build({
      entryPoints: [entry],
      bundle: true,
      write: false,
      format: "esm",
      minify: false,
      treeShaking: true,
      external: ["react", "react-dom", "react/jsx-runtime"],
      jsx: "automatic",
      nodePaths: [path.join(root, "node_modules")],
      // The source, as the build ships it: tree-shaking follows the package's sideEffects: false.
      alias: { "@kolamui/icons": path.join(root, "src/index.ts") },
      logLevel: "silent",
    });
    const code = result.outputFiles[0]?.text ?? "";
    // Every Lucide icon module holds one `node: [...]` drawing.
    return code.match(/\bnode: \[/g)?.length ?? 0;
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

describe("US-ICN-01", () => {
  it("bundles only the icons an app imports: one for Calendar, the Kolam set at most for <Icon>", async () => {
    expect(
      await drawingsBundled('import { Calendar } from "@kolamui/icons";\nconsole.log(Calendar);\n'),
    ).toBe(1);
    expect(
      await drawingsBundled(
        'import { Calendar, MapPin, ArrowRight } from "@kolamui/icons";\nconsole.log(Calendar, MapPin, ArrowRight);\n',
      ),
    ).toBe(3);
    const byName = await drawingsBundled(
      'import { Icon } from "@kolamui/icons";\nconsole.log(Icon);\n',
    );
    expect(byName).toBeGreaterThan(0);
    expect(byName).toBeLessThanOrEqual(iconNames.length);
  });
});
