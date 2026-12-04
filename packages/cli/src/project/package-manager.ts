import { spawn } from "node:child_process";
import type { PackageManager } from "./detect";

/** The command that adds packages with this manager, as the user would type it. */
export function addCommand(manager: PackageManager, packages: string[]): string[] {
  const verb = manager === "npm" ? "install" : "add";
  return [manager, verb, ...packages];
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
  const [command, ...args] = addCommand(manager, packages) as [string, ...string[]];
  return new Promise((resolve) => {
    const child = spawn(command, args, {
      cwd: root,
      stdio: ["ignore", process.stderr, process.stderr],
      shell: process.platform === "win32",
    });
    child.on("error", () => resolve(false));
    child.on("close", (code) => resolve(code === 0));
  });
}
