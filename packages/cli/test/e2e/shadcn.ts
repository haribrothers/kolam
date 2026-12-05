import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { execa } from "execa";
import { project, type TestItem } from "./support";

const part = (name: string) =>
  `export function ${name}(props: { children?: unknown }) {\n  return null;\n}\n`;
const component = (name: string, parts: string[], extra: Partial<TestItem> = {}): TestItem => ({
  name,
  version: "1.4.0",
  packages: ["tailwind-variants"],
  files: { [`registry/ui/${name}.tsx`]: parts.map(part).join("\n") },
  ...extra,
});

/** Kolam items the shadcn/ui fixture maps to, as a fake registry serves them. */
export const kolamItems = (version = "1.4.0"): TestItem[] =>
  [
    component("button", ["Button"]),
    component("card", ["Card", "CardHeader", "CardTitle", "CardDescription", "CardContent"]),
    component(
      "dialog",
      [
        "Dialog",
        "DialogTrigger",
        "DialogContent",
        "DialogHeader",
        "DialogTitle",
        "DialogDescription",
        "DialogFooter",
      ],
      { uses: ["button"] },
    ),
    component("input", ["Input"]),
    component("label", ["Label"]),
    component(
      "sheet",
      [
        "Sheet",
        "SheetTrigger",
        "SheetContent",
        "SheetHeader",
        "SheetTitle",
        "SheetDescription",
        "SheetBody",
        "SheetFooter",
        "SheetClose",
      ],
      { uses: ["button"] },
    ),
    {
      ...component("toast", ["Toaster"]),
      files: {
        "registry/ui/toast.tsx": `${part("Toaster")}\nexport function toast(message: string) {\n  return message;\n}\n`,
      },
    },
    component("theme-provider", ["ThemeProvider"]),
  ].map((item) => ({ ...item, version }));

/** A fresh copy of the shadcn/ui fixture app, in git with everything committed when asked. */
export async function shadcnProject(options: { git?: boolean } = {}): Promise<string> {
  const dir = await project("shadcn-next-app");
  if (options.git) {
    const git = (...args: string[]) =>
      execa("git", ["-c", "user.name=Test", "-c", "user.email=test@example.com", ...args], {
        cwd: dir,
      });
    await git("init", "-q");
    await git("add", "-A");
    await git("commit", "-q", "-m", "Start");
  }
  return dir;
}

/** Every file in a project except .kolam, .git and node_modules, with its content. */
export async function snapshot(dir: string, sub = ""): Promise<Record<string, string>> {
  const files: Record<string, string> = {};
  for (const entry of await readdir(path.join(dir, sub), { withFileTypes: true })) {
    if ([".kolam", ".git", "node_modules"].includes(entry.name)) continue;
    const relative = sub ? `${sub}/${entry.name}` : entry.name;
    if (entry.isDirectory()) Object.assign(files, await snapshot(dir, relative));
    else files[relative] = await readFile(path.join(dir, relative), "utf8");
  }
  return files;
}

export async function exists(file: string): Promise<boolean> {
  return stat(file).then(
    () => true,
    () => false,
  );
}

/** The newest backup folder name. */
export async function newestBackup(dir: string): Promise<string> {
  const names = (await readdir(path.join(dir, ".kolam/backup")))
    .filter((n) => /^\d{4}-/.test(n))
    .sort();
  return names[names.length - 1] as string;
}
