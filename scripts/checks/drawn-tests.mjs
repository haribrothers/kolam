#!/usr/bin/env node
// Says whether a pull request needs the browser tests that draw the motion library, which are slow
// without a graphics card. They are left out only when every changed file is known to change nothing
// that moves; a file this doesn't know counts as one that might. `main` always runs them all.
//   node scripts/checks/drawn-tests.mjs <base ref>
import { execFileSync } from "node:child_process";
import { existsSync, globSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));

/** The browser test files that draw. The site's Playwright config shares them out by this too. */
export const drawnTests = /us-mot-(28|4[1-6]|5\d|7\d)\b.*\.e2e\.ts$/;

/** Files that no page of a moving item is made from. */
const apart = [
  /^\.changeset\//,
  /^\.github\/(ISSUE_TEMPLATE|PULL_REQUEST_TEMPLATE)\//,
  /^\.github\/workflows\/(?!ci\.yml$)/,
  /^[^/]+\.md$/,
  /^packages\/cli\//,
  /^packages\/[^/]+\/(e2e\/|CHANGELOG\.md$)/,
  /^apps\/site\/(vitest\.\w+\.ts|lighthouserc\.json)$/,
  /^templates\//,
  /^scripts\/(release|templates|test|visual)\//,
  // Unit tests, and what only they and the pictures use.
  /\.test\.tsx?$/,
  /^packages\/ui\/(test|visual|states|reference)\//,
  /^packages\/ui\/(blocks|templates)\//,
  /^apps\/site\/content\/(legal|changelog)\//,
  /^apps\/site\/content\/docs\/(?!motion\.mdx$)/,
];

/** The items of packages/ui/src that move, and every item one of them is made from or shown with. */
export function movingItems(at = root) {
  const src = path.join(at, "packages/ui/src");
  const items = new Map();
  for (const { name } of readdirSync(src, { withFileTypes: true }).filter((e) => e.isDirectory())) {
    const file = path.join(src, name, "item.json");
    if (!existsSync(file)) continue;
    const { meta, uses = [] } = JSON.parse(readFileSync(file, "utf8"));
    const imports = globSync("**/*.{ts,tsx}", { cwd: path.join(src, name) })
      .filter((each) => !/\.test\.tsx?$/.test(each))
      .flatMap((each) => [
        ...readFileSync(path.join(src, name, each), "utf8").matchAll(/["'](?:\.\.\/)+([\w-]+)/g),
      ])
      .map(([, used]) => used);
    items.set(name, { moves: Boolean(meta?.family), needs: [...uses, ...imports] });
  }
  const moving = new Set();
  const add = (name) => {
    if (!items.has(name) || moving.has(name)) return;
    moving.add(name);
    items.get(name).needs.forEach(add);
  };
  for (const [name, { moves }] of items) if (moves) add(name);
  return { moving, known: new Set(items.keys()) };
}

/** The changed files that might change something that moves. None means the tests can be left out. */
export function reasonsToDraw(files, { moving, known } = movingItems()) {
  return files.filter((file) => {
    if (apart.some((each) => each.test(file))) return false;
    const test = file.match(/^apps\/site\/e2e\/(?!support\/).*\.(e2e|a11y)\.ts$/);
    if (test) return drawnTests.test(file);
    const item = file.match(/^packages\/ui\/src\/([^/]+)\//)?.[1];
    return !(item && known.has(item) && !moving.has(item));
  });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const base = process.argv[2];
  if (!base) {
    console.error("Usage: node scripts/checks/drawn-tests.mjs <base ref>");
    process.exit(2);
  }
  // A moved file counts at both its old place and its new one.
  const files = execFileSync(
    "git",
    ["diff", "--name-only", "--no-renames", "-z", `${base}...HEAD`],
    {
      cwd: root,
      encoding: "utf8",
      maxBuffer: 1 << 28,
    },
  )
    .split("\0")
    .filter(Boolean);
  const reasons = reasonsToDraw(files);
  // No changed files at all would mean the comparison went wrong.
  const needed = files.length === 0 || reasons.length > 0;
  console.error(
    needed
      ? `The tests that draw run: ${reasons.slice(0, 10).join(", ") || "no changed files found"}`
      : `The tests that draw are left out: none of the ${files.length} changed files moves anything`,
  );
  console.log(`drawn=${needed}`);
}
