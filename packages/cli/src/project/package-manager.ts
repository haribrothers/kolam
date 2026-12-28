import { type StdioOptions, spawn } from "node:child_process";
import { cliVersion } from "../version";
import type { PackageManager } from "./detect";

/**
 * A canary CLI installs Kolam's own packages from the same canary. Without a version, npm would
 * give the last stable release, which can lack what the newest items import. Every public package
 * is published with each canary, so that version is always there.
 */
export function matchCanary(packages: string[], version = cliVersion()): string[] {
  if (!version.startsWith("0.0.0-canary-")) return packages;
  return packages.map((name) => (/^@kolamui\/[^@]+$/.test(name) ? `${name}@${version}` : name));
}

/** The command that adds packages with this manager, as the user would type it. */
export function addCommand(
  manager: PackageManager,
  packages: string[],
  version?: string,
): string[] {
  const verb = manager === "npm" ? "install" : "add";
  return [manager, verb, ...matchCanary(packages, version)];
}

/**
 * Installs packages with the project's package manager. Its output goes to stderr so `--json`
 * keeps stdout clean. Resolves to false when the install fails.
 */
export function installPackages(
  root: string,
  manager: PackageManager,
  packages: string[],
): Promise<boolean> {
  if (packages.length === 0) return Promise.resolve(true);
  return runManager(root, addCommand(manager, packages));
}

/**
 * A command as one line for Windows' shell, which package managers need there. The shell drops `^`
 * and reads `>`, `<`, `|`, `&` and spaces as its own, so a version such as `^4` or `>=7 <9` goes in
 * quotes. No version holds a quote of its own, so one is left out and can't end them early.
 */
export function windowsLine(line: string[]): string {
  return line
    .map((part) => (/^[\w@./:~-]+$/.test(part) ? part : `"${part.replaceAll('"', "")}"`))
    .join(" ");
}

function runManager(root: string, line: string[]): Promise<boolean> {
  const [command, ...args] = line as [string, ...string[]];
  const stdio: StdioOptions = ["ignore", process.stderr, process.stderr];
  return new Promise((resolve) => {
    const child =
      process.platform === "win32"
        ? spawn(windowsLine(line), { cwd: root, stdio, shell: true })
        : spawn(command, args, { cwd: root, stdio });
    child.on("error", () => resolve(false));
    child.on("close", (code) => resolve(code === 0));
  });
}

/** Installs what package.json lists, with more packages added to it. */
export function installAll(
  root: string,
  manager: PackageManager,
  packages: string[],
): Promise<boolean> {
  return packages.length > 0
    ? installPackages(root, manager, packages)
    : runManager(root, [manager, "install"]);
}

/**
 * The package manager this CLI was started with, as `npx`, `pnpm dlx`, `yarn dlx` and `bunx` name
 * it; undefined when it was started some other way.
 */
export function runningPackageManager(
  env: Readonly<Record<string, string | undefined>>,
): PackageManager | undefined {
  const name = env.npm_config_user_agent?.split("/")[0];
  return (["npm", "pnpm", "yarn", "bun"] as const).find((manager) => manager === name);
}

/**
 * Runs something that Ctrl-C shouldn't end half way: the key still stops the package manager, and
 * the caller, who hears about it, can put things back first.
 */
export async function uninterrupted<T>(
  run: () => Promise<T>,
): Promise<{ result: T; stopped: boolean }> {
  let stopped = false;
  const onStop = () => {
    stopped = true;
  };
  process.on("SIGINT", onStop);
  try {
    const result = await run();
    return { result, stopped };
  } finally {
    process.off("SIGINT", onStop);
  }
}
