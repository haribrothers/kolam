import { mkdir, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import type { RegistryManifest } from "@kolamui/schema";
import { inlineStyles } from "./inline-styles.ts";

interface ComponentItemJson {
  name: string;
  kind: "component";
  version: string;
  status?: "internal" | "preview" | "stable" | "deprecated";
  title: string;
  summary?: string;
  packages?: string[];
  /** npm packages each primitive implementation needs, on top of `packages`. */
  primitivePackages?: Partial<Record<"base-ui" | "radix", string[]>>;
}

/**
 * Turns Kolam's component folders into a standard registry source project: one file per
 * primitive with the shared styles inlined, and a kolam-registry.json that lists them.
 * The result builds with the same checks as any other registry.
 */
export async function writeSourceProject(uiSrc: string, outDir: string): Promise<RegistryManifest> {
  await rm(outDir, { recursive: true, force: true });
  const items: RegistryManifest["items"] = [];
  for (const name of (await readdir(uiSrc)).sort()) {
    const folder = path.join(uiSrc, name);
    if (!(await stat(folder)).isDirectory()) continue;
    const item = JSON.parse(
      await readFile(path.join(folder, "item.json"), "utf8"),
    ) as ComponentItemJson;
    if (item.name !== name) {
      throw new Error(`${folder}/item.json is named ${item.name}; it must match its folder.`);
    }
    const styles = await readFile(path.join(folder, "styles.ts"), "utf8").catch(() => "");
    // A component that uses no primitive is one <name>.tsx file, installed whatever the project's
    // primitives, so its item lists none.
    if (await emit(outDir, `registry/ui/${name}.tsx`, folder, `${name}.tsx`, styles)) {
      items.push({
        name: item.name,
        kind: item.kind,
        version: item.version,
        title: item.title,
        ...(item.status ? { status: item.status } : {}),
        ...(item.summary ? { summary: item.summary } : {}),
        ...(item.packages?.length ? { packages: [...item.packages].sort() } : {}),
        files: [`registry/ui/${name}.tsx`],
      });
      continue;
    }
    const primitives: ("base-ui" | "radix")[] = ["base-ui"];
    await emit(outDir, `registry/ui/${name}.tsx`, folder, "base-ui.tsx", styles);
    const hasRadix = await emit(outDir, `registry/radix/${name}.tsx`, folder, "radix.tsx", styles);
    if (hasRadix) primitives.push("radix");

    const packages = new Set(item.packages ?? []);
    for (const primitive of primitives) {
      for (const pkg of item.primitivePackages?.[primitive] ?? []) packages.add(pkg);
    }
    items.push({
      name: item.name,
      kind: item.kind,
      version: item.version,
      title: item.title,
      ...(item.status ? { status: item.status } : {}),
      ...(item.summary ? { summary: item.summary } : {}),
      primitives,
      ...(packages.size > 0 ? { packages: [...packages].sort() } : {}),
      files: [`registry/ui/${name}.tsx`],
      ...(hasRadix ? { variants: { radix: { files: [`registry/radix/${name}.tsx`] } } } : {}),
    });
  }
  const manifest: RegistryManifest = { name: "kolam", items };
  await writeFile(
    path.join(outDir, "kolam-registry.json"),
    `${JSON.stringify(manifest, null, 2)}\n`,
  );
  return manifest;
}

async function emit(
  outDir: string,
  target: string,
  folder: string,
  file: string,
  styles: string,
): Promise<boolean> {
  let component: string;
  try {
    component = await readFile(path.join(folder, file), "utf8");
  } catch {
    return false;
  }
  const destination = path.join(outDir, target);
  await mkdir(path.dirname(destination), { recursive: true });
  await writeFile(destination, styles ? inlineStyles(component, styles) : component);
  return true;
}
