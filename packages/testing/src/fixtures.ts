import { cp, mkdir, mkdtemp, rm, stat, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const fixtureNames = ["next-app", "vite-app", "shadcn-next-app"] as const;
export type FixtureName = (typeof fixtureNames)[number];

/**
 * Fixture apps outside the workspace: their dependencies are never installed (tests read only
 * their files), so they can list packages the monorepo doesn't use.
 */
const standalone: Partial<Record<FixtureName, string>> = {
  "shadcn-next-app": "../shadcn-fixtures/next-app",
};

export function fixtureDirectory(name: FixtureName): string {
  return fileURLToPath(new URL(standalone[name] ?? `../fixtures/${name}`, import.meta.url));
}

export interface FixtureCopy {
  readonly dir: string;
  cleanup(): Promise<void>;
}

export interface CopyFixtureOptions {
  /**
   * Put the copy in `packages/testing/.tmp` instead of the system temp folder. Turbopack compiles
   * only files under the workspace root, so a Next.js production build of the copy needs this to
   * follow the linked node_modules.
   */
  inWorkspace?: boolean;
}

/**
 * Copies a fixture app to a temporary folder so a test can change it freely. Its installed
 * dependencies are linked, not copied, so the copy still type-checks and builds.
 */
export async function copyFixture(
  name: FixtureName,
  options: CopyFixtureOptions = {},
): Promise<FixtureCopy> {
  const source = fixtureDirectory(name);
  const parent = options.inWorkspace
    ? fileURLToPath(new URL("../.tmp", import.meta.url))
    : tmpdir();
  await mkdir(parent, { recursive: true });
  const dir = await mkdtemp(path.join(parent, `kolam-${name}-`));
  await cp(source, dir, {
    recursive: true,
    filter: (file) => {
      const relative = path.relative(source, file);
      return !/^(node_modules|\.next|dist|\.react-router)(\/|$)/.test(relative);
    },
  });
  const modules = path.join(source, "node_modules");
  const installed = await stat(modules).then(
    () => true,
    () => false,
  );
  if (installed) await symlink(modules, path.join(dir, "node_modules"), "junction");
  return { dir, cleanup: () => rm(dir, { recursive: true, force: true }) };
}
