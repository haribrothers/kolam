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
