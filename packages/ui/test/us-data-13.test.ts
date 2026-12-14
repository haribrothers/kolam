// @vitest-environment node
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("../", import.meta.url));

/** The chart sources: the chart, stat card and bar list components and the charts block. */
async function chartSources(): Promise<string[]> {
  const files = ["chart", "stat-card", "bar-list"].flatMap((name) =>
    ["styles.ts", `${name}.tsx`].map((file) => path.join(root, "src", name, file)),
  );
  const block = path.join(root, "blocks", "charts-01");
  for (const file of await readdir(block)) {
    if (/\.tsx?$/.test(file) && !file.includes(".test.")) files.push(path.join(block, file));
  }
  return files;
}

describe("US-DATA-13 Theme charts with the chart tokens", () => {
  it("has no raw hex colour in any chart source", async () => {
    for (const file of await chartSources()) {
      const source = await readFile(file, "utf8");
      expect(source.match(/#[0-9a-f]{3,8}\b/gi), path.relative(root, file)).toBeNull();
    }
  });

  it("colours series from the chart tokens in order", async () => {
    const chart = await readFile(path.join(root, "src/chart/chart.tsx"), "utf8");
    expect(chart).toMatch(/var\(--chart-\$\{slot\}\)/);
    expect(chart).toContain("--chart-fill-style");
  });
});
