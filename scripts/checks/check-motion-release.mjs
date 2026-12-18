#!/usr/bin/env node
// Fails a pull request that moves a motion-library item out of `internal` without a row in its
// description that says it was tested in Safari, in Firefox and on a real phone, and compared side
// by side. CI can't do that testing, so it asks the people who did it to record it.
//   node scripts/checks/check-motion-release.mjs <base ref>, with the description in PR_BODY
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));
export const columns = ["Safari", "Firefox", "Phone", "Compared"];

/** Cells that say nothing about a test. */
const empty = /^(?:[-–—…._?x✓✔\s]*|yes|no|ok|done|todo|tbd|n\/?a|not tested|pending)$/i;

/** Whether an item.json is a motion-library item that people can see. */
const isOut = (item) =>
  Boolean(item) &&
  (item.kind === "effect" || Boolean(item.meta?.family)) &&
  (item.status ?? "stable") !== "internal";

/** The motion items that are out now and weren't before. Each list holds parsed item.json files. */
export function releasedItems(before, now) {
  const out = new Set(before.filter(isOut).map((item) => item.name));
  return now
    .filter((item) => isOut(item) && !out.has(item.name))
    .map((item) => item.name)
    .sort();
}

/** What a description lacks for the items it releases, a line each. */
export function evidenceProblems(names, body) {
  const rows = new Map();
  let order = [];
  for (const line of body.replace(/<!--[\s\S]*?-->/g, "").split(/\r?\n/)) {
    if (!line.trim().startsWith("|")) {
      order = [];
      continue;
    }
    const cells = line
      .trim()
      .replace(/^\||\|$/g, "")
      .split("|")
      .map((cell) => cell.trim());
    if (cells[0]?.toLowerCase() === "item") {
      order = cells;
      continue;
    }
    if (order.length === 0) continue;
    rows.set(
      cells[0].replace(/`/g, ""),
      Object.fromEntries(order.map((name, index) => [name, cells[index] ?? ""])),
    );
  }
  return names.flatMap((name) => {
    const row = rows.get(name);
    if (!row) return [`${name}: no row in the "Motion items tested by hand" table`];
    const missing = columns.filter((column) => empty.test(row[column] ?? ""));
    return missing.length > 0 ? [`${name}: nothing recorded for ${missing.join(", ")}`] : [];
  });
}

/** Every item.json of the UI package at a commit. */
function itemsAt(ref) {
  const git = (...args) =>
    execFileSync("git", args, { cwd: root, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  const files = git("ls-tree", "-r", "--name-only", ref, "packages/ui/src", "packages/ui/effects")
    .split("\n")
    .filter((file) => file.endsWith("/item.json"));
  return files.map((file) => JSON.parse(git("show", `${ref}:${file}`)));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const base = process.argv[2];
  if (!base) {
    console.error("Usage: PR_BODY=… node scripts/checks/check-motion-release.mjs <base ref>");
    process.exit(2);
  }
  const names = releasedItems(itemsAt(base), itemsAt("HEAD"));
  const problems = evidenceProblems(names, process.env.PR_BODY ?? "");
  if (problems.length > 0) {
    console.error(
      `✖ These motion items leave internal, but the pull request doesn't say how they were tested:\n${problems.map((line) => `  ${line}`).join("\n")}\nAdd the table from .github/PULL_REQUEST_TEMPLATE/motion-release.md to its description, then run this job again.`,
    );
    process.exit(1);
  }
  console.log(
    names.length > 0
      ? `✔ Tests recorded for ${names.join(", ")}`
      : "✔ No motion item leaves internal",
  );
}
