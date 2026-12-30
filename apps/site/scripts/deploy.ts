// Builds the site for one environment and deploys it, so a build is never deployed to the other
// environment's Worker. Usage: node scripts/deploy.ts staging|production
//
// staging    → the top-level Worker in wrangler.jsonc (staging.kolamui.com): every item and page.
// production → the `production` environment (kolamui.com): no internal items or pages, and its
//              assets leave out the staging registry, which only staging serves.
import { execFileSync } from "node:child_process";
import { rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const target = process.argv[2];
if (target !== "staging" && target !== "production") {
  console.error("Usage: node scripts/deploy.ts staging|production");
  process.exit(1);
}

const site = fileURLToPath(new URL("..", import.meta.url));
const env = { ...process.env, KOLAM_SITE_ENV: target };
const run = (args: string[]) =>
  execFileSync("pnpm", args, {
    cwd: site,
    env,
    stdio: "inherit",
    shell: process.platform === "win32",
  });

run(["run", "build"]);
if (target === "production") {
  // Every version the site is about to serve must be kept, so later updates can merge with it.
  run(["--workspace-root", "run", "registry:versions", "check-recorded"]);
  await rm(path.join(site, ".open-next/assets/r-staging"), { recursive: true, force: true });
}
run([
  "exec",
  "opennextjs-cloudflare",
  "deploy",
  ...(target === "production" ? ["--env", "production"] : []),
]);
