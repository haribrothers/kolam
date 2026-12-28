// Makes the two files Cloudflare runs, in .open-next/start: `worker.js`, the small file it reads at
// the start (worker.ts), and `site.js`, the whole site, read when the first request needs it
// (worker-site.ts). Runs last in the build. wrangler.jsonc uploads both as they are.
import { execFileSync } from "node:child_process";
import { mkdir, rename, rm, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const site = fileURLToPath(new URL("..", import.meta.url));
const start = path.join(site, ".open-next/start");
const bundled = path.join(site, ".open-next/site-bundle");

await rm(start, { recursive: true, force: true });
await rm(bundled, { recursive: true, force: true });
await mkdir(start, { recursive: true });

// Wrangler knows how Cloudflare runs Node.js code, so it bundles the site. It uploads nothing here.
execFileSync(
  "pnpm",
  [
    "exec",
    "wrangler",
    "deploy",
    "worker-site.ts",
    "--dry-run",
    "--bundle",
    "--env=",
    "--outdir",
    bundled,
  ],
  {
    cwd: site,
    // Without this, Wrangler hands a deploy of a Next.js site over to its adapter.
    env: { ...process.env, OPEN_NEXT_DEPLOY: "true", WRANGLER_SEND_METRICS: "false" },
    stdio: ["ignore", "ignore", "inherit"],
    shell: process.platform === "win32",
  },
);
await rename(path.join(bundled, "worker-site.js"), path.join(start, "site.js"));
await rm(bundled, { recursive: true, force: true });

const worker = path.join(start, "worker.js");
await build({
  absWorkingDir: site,
  entryPoints: ["worker.ts"],
  outfile: worker,
  bundle: true,
  format: "esm",
  target: "es2024",
  external: ["./site.js"],
});

const kilobytes = async (file: string) => Math.round((await stat(file)).size / 1024);
const size = await kilobytes(worker);
if (size > 50)
  throw new Error(
    `The Worker's first file is ${size} kB. Keep it under 50 kB, so the site starts in time: load what it needs in worker-site.ts.`,
  );
console.log(
  `✔ The Worker starts with ${size} kB and loads the site's ${await kilobytes(path.join(start, "site.js"))} kB on the first request`,
);
