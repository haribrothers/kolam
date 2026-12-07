import { spawn } from "node:child_process";
import { mkdir, mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fixtureDirectory } from "@internal/testing/fixtures";
import { bin, kolam, project, type TestItem } from "./support";

/** A folder Chromium can't be found in, so render checks are skipped. */
export async function noChromium(): Promise<Record<string, string>> {
  const dir = await mkdtemp(path.join(tmpdir(), "kolam-no-browsers-"));
  return { PLAYWRIGHT_BROWSERS_PATH: dir };
}

/**
 * Stand-ins for Kolam's card and badge: small components styled with tokens, so previews render
 * without the real registry.
 */
export const kolamPieces: TestItem[] = [
  {
    name: "card",
    files: {
      "registry/ui/card.tsx": `import type { ComponentProps } from "react";

export function Card({ className = "", ...props }: ComponentProps<"div">) {
  return (
    <div
      className={\`flex flex-col gap-3 rounded-card border border-border bg-surface p-4 text-foreground \${className}\`}
      {...props}
    />
  );
}

export function CardHeader(props: ComponentProps<"div">) {
  return <div className="flex flex-col gap-1" {...props} />;
}

export function CardTitle({ className = "", ...props }: ComponentProps<"div">) {
  return <div className={\`font-semibold \${className}\`} {...props} />;
}

export function CardDescription(props: ComponentProps<"p">) {
  return <p className="text-muted-foreground text-sm" {...props} />;
}

export function CardContent(props: ComponentProps<"div">) {
  return <div {...props} />;
}
`,
    },
  },
  {
    name: "badge",
    files: {
      "registry/ui/badge.tsx": `import type { ReactNode } from "react";

export function Badge({
  variant = "default",
  children,
}: {
  variant?: "default" | "success" | "danger";
  children: ReactNode;
}) {
  const tone =
    variant === "success"
      ? "bg-success-subtle text-success-text"
      : variant === "danger"
        ? "bg-danger-subtle text-danger-text"
        : "bg-muted text-foreground";
  return <span className={\`inline-flex rounded-badge px-2 py-0.5 text-xs \${tone}\`}>{children}</span>;
}
`,
    },
  },
];

/** Links the fixture app's installed packages (React, Vite, Tailwind…) into a project folder. */
export async function linkPackages(dir: string): Promise<void> {
  await rm(path.join(dir, "node_modules"), { recursive: true, force: true });
  await symlink(
    path.join(fixtureDirectory("vite-app"), "node_modules"),
    path.join(dir, "node_modules"),
    "junction",
  );
}

/** Runs `kolam registry init --yes` in an empty folder and returns the new project's folder. */
export async function starter(
  kolamUrl: string,
  options: { namespace?: string; link?: boolean } = {},
): Promise<string> {
  const parent = await project({});
  const run = await kolam(
    ["registry", "init", "--yes", "--namespace", options.namespace ?? "@acme"],
    {
      cwd: parent,
      env: { KOLAM_REGISTRY_URL: kolamUrl },
    },
  );
  if (run.exitCode !== 0) throw new Error(`registry init failed:\n${run.stdout}\n${run.stderr}`);
  const dir = path.join(parent, `${(options.namespace ?? "@acme").slice(1)}-ui`);
  if (options.link !== false) await linkPackages(dir);
  return dir;
}

/** A registry project with the given files and a kolam-registry.json. */
export async function registryProject(
  manifest: unknown,
  files: Record<string, string> = {},
  config: Record<string, unknown> | false = {},
): Promise<string> {
  const dir = await project({
    "kolam-registry.json": JSON.stringify(manifest, null, 2),
    "package.json": JSON.stringify({ name: "acme-ui", private: true, type: "module" }),
    ...(config === false
      ? {}
      : { "kolam.json": JSON.stringify({ tailwind: { css: "styles/globals.css" }, ...config }) }),
    ...files,
  });
  return dir;
}

export interface DevRun {
  url: string;
  output(): string;
  stop(): Promise<number | null>;
}

/** Starts `kolam dev` and waits until it prints where the preview runs. */
export async function startDev(
  cwd: string,
  args: string[],
  env: Record<string, string> = {},
): Promise<DevRun> {
  const child = spawn(process.execPath, [bin, "dev", ...args], {
    cwd,
    env: { ...process.env, CI: "1", NO_COLOR: "1", ...env },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let output = "";
  child.stdout.on("data", (chunk: Buffer) => {
    output += chunk.toString();
  });
  child.stderr.on("data", (chunk: Buffer) => {
    output += chunk.toString();
  });
  const url = await new Promise<string>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`kolam dev didn't start:\n${output}`)), 60_000);
    const check = () => {
      const found = /Preview at (http:\/\/localhost:\d+)/.exec(output);
      if (found) {
        clearTimeout(timer);
        resolve(found[1] as string);
      }
    };
    child.stdout.on("data", check);
    child.once("exit", () => {
      clearTimeout(timer);
      reject(new Error(`kolam dev exited:\n${output}`));
    });
  });
  return {
    url,
    output: () => output,
    stop: () =>
      new Promise((resolve) => {
        if (child.exitCode !== null) return resolve(child.exitCode);
        child.once("exit", (code) => resolve(code));
        child.kill("SIGTERM");
      }),
  };
}

/** Writes a file inside a project, creating its folder. */
export async function put(dir: string, file: string, content: string): Promise<void> {
  await mkdir(path.dirname(path.join(dir, file)), { recursive: true });
  await writeFile(path.join(dir, file), content);
}
