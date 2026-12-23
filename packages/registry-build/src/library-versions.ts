import { readFile } from "node:fs/promises";
import path from "node:path";
import { libraries, type PackageMajors } from "./libraries.ts";

/**
 * The major version of each library package the UI package depends on, read from the version
 * installed for it. A library package the UI package doesn't depend on fails, named.
 */
export async function readPackageMajors(uiRoot: string): Promise<PackageMajors> {
  const manifest = JSON.parse(await readFile(path.join(uiRoot, "package.json"), "utf8")) as {
    dependencies?: Record<string, string>;
  };
  const dependencies = manifest.dependencies ?? {};
  const majors: Record<string, string> = {};
  for (const library of libraries) {
    for (const name of library.packages) {
      if (!(name in dependencies)) {
        throw new Error(
          `${name} (${library.name}) is not a dependency of the UI package, so its version is unknown.`,
        );
      }
      const installed = JSON.parse(
        await readFile(path.join(uiRoot, "node_modules", name, "package.json"), "utf8"),
      ) as { version: string };
      majors[name] = installed.version.split(".")[0] ?? installed.version;
    }
  }
  return majors;
}

/**
 * A package with the versions an item is built for, such as `recharts@^3` or, before a first major
 * version, `three@^0.188`: a project that doesn't have it yet gets one the item works with rather
 * than whatever is newest that day. Kolam's own packages release with the items and stay unversioned.
 */
export async function versionedPackages(uiRoot: string): Promise<(name: string) => string> {
  const manifest = JSON.parse(await readFile(path.join(uiRoot, "package.json"), "utf8")) as {
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
  };
  const versions = new Map<string, string>();
  for (const name of Object.keys({ ...manifest.devDependencies, ...manifest.dependencies })) {
    if (name.startsWith("@kolamui/") || name.startsWith("@internal/")) continue;
    const installed = JSON.parse(
      await readFile(path.join(uiRoot, "node_modules", name, "package.json"), "utf8"),
    ) as { version: string };
    const [major = "0", minor = "0"] = installed.version.split(".");
    versions.set(name, major === "0" ? `^0.${minor}` : `^${major}`);
  }
  return (name) => (versions.has(name) ? `${name}@${versions.get(name)}` : name);
}
