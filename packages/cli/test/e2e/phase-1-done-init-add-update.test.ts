import { readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import type { FixtureName } from "@internal/testing/fixtures";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, kolam, project, readJson, readText, registry, type TestItem } from "./support";

afterEach(cleanup);

const lines = (...l: string[]) => `${l.join("\n")}\n`;

// Items shaped like the real ones: dialog has a Base UI and a Radix file, uses button and drawer,
// and needs a shared package plus one package per primitive.
const buttonV1 = lines(
  '"use client";',
  'import { cn } from "@/lib/utils";',
  "",
  'export const buttonSize = "h-9";',
  "",
  "export function Button(props: { className?: string }) {",
  "  return cn(props.className, buttonSize);",
  "}",
);
const buttonV2 = buttonV1.replace('buttonSize = "h-9"', 'buttonSize = "h-control-md"');

const drawer = (primitive: string) =>
  lines(
    '"use client";',
    `// Drawer on ${primitive}`,
    "export function Drawer() {",
    "  return null;",
    "}",
  );

const dialogV1 = (primitive: string) =>
  lines(
    '"use client";',
    `// Dialog on ${primitive}`,
    'import { Button } from "@/components/ui/button";',
    'import { Drawer } from "@/components/ui/drawer";',
    "",
    'export const dialogTitle = "text-lg font-semibold";',
    "",
    "export function Dialog() {",
    "  return [Button, Drawer];",
    "}",
    "",
    'export const dialogFooter = "flex justify-end gap-2";',
  );
// The newer dialog changes only its footer.
const dialogV2 = (primitive: string) =>
  dialogV1(primitive).replace(
    'dialogFooter = "flex justify-end gap-2"',
    'dialogFooter = "flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"',
  );

const items = (version: string, dialog: typeof dialogV1, button: string): TestItem[] => [
  {
    name: "button",
    version,
    primitives: ["base-ui", "radix"],
    packages: ["tailwind-variants"],
    files: { "registry/ui/button.tsx": button },
  },
  {
    name: "drawer",
    version: "1.0.0",
    primitives: ["base-ui", "radix"],
    packages: ["tailwind-variants"],
    primitivePackages: { "base-ui": ["@base-ui/react"], radix: ["radix-ui"] },
    files: { "registry/ui/drawer.tsx": drawer("base-ui") },
    radixFiles: { "registry/radix/drawer.tsx": drawer("radix") },
  },
  {
    name: "dialog",
    version,
    uses: ["button", "drawer"],
    primitives: ["base-ui", "radix"],
    packages: ["tailwind-variants"],
    primitivePackages: { "base-ui": ["@base-ui/react"], radix: ["radix-ui"] },
    files: { "registry/ui/dialog.tsx": dialog("base-ui") },
    radixFiles: { "registry/radix/dialog.tsx": dialog("radix") },
  },
];

const exists = (file: string) =>
  stat(file).then(
    () => true,
    () => false,
  );

const cases: { fixture: FixtureName; primitives: "base-ui" | "radix"; rsc: boolean }[] = [
  { fixture: "next-app", primitives: "base-ui", rsc: true },
  { fixture: "vite-app", primitives: "radix", rsc: false },
];

const runtimePackages = ["@base-ui/react", "radix-ui", "tailwind-variants"];

/** Takes the packages the items need out of the copied app, so add has to install them. */
async function withoutRuntimePackages(dir: string): Promise<void> {
  const file = path.join(dir, "package.json");
  const pkg = await readJson(file);
  for (const name of runtimePackages) delete pkg.dependencies[name];
  await writeFile(file, `${JSON.stringify(pkg, null, 2)}\n`);
}

describe("Phase 1 done when: init, add dialog, update", () => {
  for (const { fixture, primitives, rsc } of cases) {
    it(`initialises ${fixture}, adds dialog, then updates: unedited files fast-forward, the edited one merges (${primitives})`, async () => {
      const server = await registry(items("1.0.0", dialogV1, buttonV1));
      const dir = await project(fixture);
      const env = { KOLAM_REGISTRY_URL: server.url };
      const file = (name: string) => path.join(dir, "src/components/ui", `${name}.tsx`);
      // Without React Server Components the "use client" line is left out of installed files.
      const installed = (text: string) => (rsc ? text : text.replace('"use client";\n', ""));
      await withoutRuntimePackages(dir);

      const init = await kolam(["init", "--yes", "--no-ai", "--primitives", primitives], {
        cwd: dir,
        env,
      });
      expect(init.exitCode, init.stdout + init.stderr).toBe(0);
      expect((await readJson(path.join(dir, "kolam.json"))).primitives).toBe(primitives);

      // add dialog brings in what it uses and the packages for the project's primitive only.
      const add = await kolam(["add", "dialog"], { cwd: dir, env });
      expect(add.exitCode, add.stdout + add.stderr).toBe(0);
      expect(await readText(file("dialog"))).toBe(installed(dialogV1(primitives)));
      expect(await readText(file("drawer"))).toBe(installed(drawer(primitives)));
      expect(await readText(file("button"))).toBe(installed(buttonV1));
      const primitivePackage = primitives === "radix" ? "radix-ui" : "@base-ui/react";
      expect(add.installs).toEqual([`npm install tailwind-variants ${primitivePackage}`]);
      const lock = await readJson(path.join(dir, "kolam.lock"));
      expect(Object.keys(lock.items).sort()).toEqual(["button", "dialog", "drawer"]);
      expect(lock.items.dialog.version).toBe("1.0.0");
      expect(lock.items.dialog.primitives).toBe(primitives);
      expect(lock.items.dialog.packages).toEqual([primitivePackage, "tailwind-variants"]);

      // Kolam publishes newer dialog and button (drawer stays at 1.0.0); the developer has edited
      // the dialog's title.
      await server.publish(items("1.1.0", dialogV2, buttonV2));
      const edited = (await readFile(file("dialog"), "utf8")).replace(
        'dialogTitle = "text-lg font-semibold"',
        'dialogTitle = "text-xl font-bold tracking-tight"',
      );
      await writeFile(file("dialog"), edited);

      const update = await kolam(["update"], { cwd: dir, env });
      expect(update.exitCode, update.stdout + update.stderr).toBe(0);
      expect(update.stdout).toContain("✔ Updated button.tsx to 1.1.0.");
      expect(update.stdout).toContain("✔ Updated dialog.tsx to 1.1.0. Your edits are kept.");

      // Unedited files fast-forward to exactly the new upstream content.
      expect(await readText(file("button"))).toBe(installed(buttonV2));
      // The edited file keeps the local edit and takes the upstream change, with no conflict.
      const merged = await readText(file("dialog"));
      expect(merged).toBe(
        installed(dialogV2(primitives)).replace(
          'dialogTitle = "text-lg font-semibold"',
          'dialogTitle = "text-xl font-bold tracking-tight"',
        ),
      );
      expect(merged).not.toMatch(/^(<<<<<<<|=======|>>>>>>>)/m);
      // An item with no newer version is left as it was.
      expect(await readText(file("drawer"))).toBe(installed(drawer(primitives)));

      const after = await readJson(path.join(dir, "kolam.lock"));
      expect(after.items.dialog.version).toBe("1.1.0");
      expect(after.items.button.version).toBe("1.1.0");
      expect(after.items.drawer.version).toBe("1.0.0");
      expect(await exists(path.join(dir, ".kolam/backup"))).toBe(true);

      // Nothing is left to update.
      const again = await kolam(["update"], { cwd: dir, env });
      expect(again.exitCode).toBe(0);
      expect(again.stdout).toContain("All installed items are up to date.");
    });
  }
});
