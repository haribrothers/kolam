// Builds the site for one environment and deploys it, so a build is never deployed to the other
// environment. Usage: node scripts/deploy.ts staging|production
//
// staging    → staging.kolamui.com: every item and page, and the staging registry behind its token.
// production → kolamui.com: no internal items or pages, and no staging registry.
//
// The staging registry's token is sent with the deploy when KOLAM_REGISTRY_TOKEN is set, as it is in
// the "Deploy staging" workflow. Otherwise Cloudflare copies it from the newest version uploaded,
// which may not be the one online, and the deploy stops if that version has none.
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const target = process.argv[2];
if (target !== "staging" && target !== "production") {
  console.error("Usage: node scripts/deploy.ts staging|production");
  process.exit(1);
}

const site = fileURLToPath(new URL("..", import.meta.url));
// Only the staging deploy gets the token: the build and the public site have no use for it.
const { KOLAM_REGISTRY_TOKEN, ...rest } = process.env;
const registryToken = target === "staging" ? KOLAM_REGISTRY_TOKEN?.trim() : undefined;
const env = { ...rest, KOLAM_SITE_ENV: target };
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
}

const deploy = ["exec", "wrangler", "deploy", "--env", target];
if (registryToken) {
  // In a file only this user can read, so the token is never part of a command or an error message.
  const folder = mkdtempSync(join(tmpdir(), "kolam-deploy-"));
  try {
    const file = join(folder, "secrets.json");
    writeFileSync(file, JSON.stringify({ KOLAM_REGISTRY_TOKEN: registryToken }), { mode: 0o600 });
    run([...deploy, "--secrets-file", file]);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
} else {
  run(deploy);
}
