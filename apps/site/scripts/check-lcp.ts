// Runs after Lighthouse CI. Fails when a page's median LCP is over 2 s (NFR-PERF-03). Lighthouse CI
// can't make this check itself: see `lcpOf` for the loads whose estimate is wrong.
import { readdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { type LighthouseReport, lcpByPage } from "../src/lib/lighthouse-lcp.ts";

const limit = 2000;
const folder = fileURLToPath(new URL("../.lighthouseci/", import.meta.url));

const files = (await readdir(folder)).filter((name) => /^lhr-.*\.json$/.test(name)).sort();
if (files.length === 0) throw new Error("No Lighthouse reports found in .lighthouseci.");
const reports = await Promise.all(
  files.map(
    async (name): Promise<LighthouseReport> => JSON.parse(await readFile(folder + name, "utf8")),
  ),
);

let failed = false;
console.log(`LCP, median of each page's loads (limit ${limit} ms; * corrected estimate)`);
for (const { url, median, loads } of lcpByPage(reports)) {
  const ok = median <= limit;
  if (!ok) failed = true;
  const each = loads.map((load) => `${Math.round(load.lcp)}${load.corrected ? "*" : ""}`);
  console.log(`${ok ? "✔" : "✘"} ${Math.round(median)} ms  ${url}  (${each.join(", ")})`);
}
if (failed) process.exitCode = 1;
