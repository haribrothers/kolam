import { cp, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { KolamError } from "@kolamui/registry";
import type { KolamJson, KolamLock } from "@kolamui/schema";
import type { Context } from "../context";
import type { FilePlan, Resolved } from "../install";
import { parseConfig } from "../project/config";
import { installAll, runningPackageManager, uninterrupted } from "../project/package-manager";
import { askAll, Cancelled } from "../prompts";
import { fetchIndex, registriesOf } from "../registry-index";
import { checkStatus, resolveAll } from "../resolve";
import { runInstall } from "../run-install";
import {
  copyStarter,
  namePackage,
  removeFrontPage,
  type StarterFramework,
  starterFrameworks,
} from "../starters";
import type { Setup } from "./init";

/** Files a folder may have and still be a place for a new app. */
const ignorable = new Set([".git", ".DS_Store", "Thumbs.db"]);

/** True for a folder with nothing of the person's in it: `git init` before `kolam init` is fine. */
export async function isEmptyFolder(dir: string): Promise<boolean> {
  const names = await readdir(dir).catch(() => null);
  return names?.every((name) => ignorable.has(name)) ?? false;
}

/**
 * A template and everything it uses, from the registry. An id that is no template stops here with
 * the ones there are, before any question and any file.
 */
export async function resolveTemplate(
  ctx: Context,
  template: string,
  css: string,
): Promise<Resolved[]> {
  const config = parseConfig({ tailwind: { css } });
  const [kolam] = registriesOf(ctx, config);
  const index = kolam && (await fetchIndex(ctx, kolam));
  if (index?.ok) {
    const templates = index.index.items.filter((item) => item.kind === "template");
    if (!templates.some((item) => item.name === template)) {
      const available = templates.map((item) => item.name).join(", ");
      throw new KolamError(
        "E_NOT_FOUND",
        available
          ? `Unknown template “${template}”. Available: ${available}.`
          : `Unknown template “${template}”. There are no templates in this registry yet.`,
      );
    }
  }
  return resolveAll(ctx, config, { lockfileVersion: 1, items: {} }, [template]);
}

/** What came along with a template: dozens of items, whose names would fill the screen. */
export function alongside(count: number): string {
  if (count === 0) return "";
  return `, plus ${count} ${count === 1 ? "component" : "components and blocks"}`;
}

/** The ✔ line of a template: its own files, and how much came along. */
export function templateReport(ctx: Context, resolved: Resolved[]) {
  return (plans: FilePlan[]) => {
    if (ctx.out.json) return;
    const template = resolved.find((entry) => entry.requested);
    const own = plans.filter((plan) => plan.entry === template && plan.status !== "skipped");
    ctx.out.ok(`${template?.source.id} — ${own.length} files${alongside(resolved.length - 1)}`);
  };
}

export async function askFramework(): Promise<StarterFramework> {
  const { framework } = await askAll([
    {
      kind: "select",
      key: "framework",
      message: "Which framework?",
      initial: "next",
      options: starterFrameworks,
    },
  ]);
  return framework as StarterFramework;
}

interface NewApp {
  template: string;
  framework: StarterFramework;
  resolved: Resolved[];
  /** Applies the flags given to the starter's kolam.json and theme block. */
  setUp: (staged: Context) => Promise<{ setup: Setup; lock: KolamLock; config: KolamJson }>;
}

/**
 * Makes a new app: the starter and the template are put together in a temporary folder, so the
 * person's folder gets a whole app or nothing. Only npm runs in the folder itself, and when that
 * fails the folder is emptied again.
 */
export async function createApp(ctx: Context, app: NewApp): Promise<unknown> {
  const { cwd, out } = ctx;
  const { framework, resolved, template } = app;
  const manager = runningPackageManager(ctx.env) ?? "npm";
  const label = starterFrameworks.find((one) => one.value === framework)?.label;
  const staging = await mkdtemp(path.join(tmpdir(), "kolam-new-app-"));
  try {
    const staged: Context = {
      ...ctx,
      cwd: staging,
      interactive: false,
      options: { ...ctx.options, cwd: staging, yes: true },
    };
    await copyStarter(framework, staging);
    await namePackage(staging, cwd);
    const routes = resolved.find((entry) => entry.requested)?.item.meta?.routes;
    if (Array.isArray(routes) && routes.includes("/")) await removeFrontPage(framework, staging);
    const { setup, lock, config } = await app.setUp(staged);
    for (const entry of resolved) checkStatus(ctx, config, entry);
    const installed = (await runInstall(staged, config, lock, resolved, {
      leavePackages: true,
      prefer: "registry",
      report: (plans) => {
        if (!out.json) out.ok(`${label} starter`);
        templateReport(ctx, resolved)(plans);
      },
    })) as { packages: string[] } & Record<string, unknown>;
    // The app is new, so there is nothing to go back to.
    await rm(path.join(staging, ".kolam"), { recursive: true, force: true });

    const packages = [...new Set([...setup.packages, ...installed.packages])].sort();
    const files = await filesIn(staging);
    const had = new Set(await readdir(cwd));
    const empty = async () => {
      for (const name of await readdir(cwd)) {
        if (!had.has(name)) await rm(path.join(cwd, name), { recursive: true, force: true });
      }
    };
    try {
      await cp(staging, cwd, { recursive: true });
      if (!out.json) out.line(`Installing packages with ${manager}…`);
      const { result: done, stopped } = await uninterrupted(() =>
        installAll(cwd, manager, packages),
      );
      if (stopped) throw new Cancelled();
      if (!done) {
        throw new KolamError(
          "E_VALIDATION",
          `Installing packages with ${manager} failed, so the folder is empty again. Check your connection and run the command again.`,
        );
      }
    } catch (error) {
      await empty();
      throw error;
    }
    if (!out.json) out.line(`Done. Run ${manager} run dev to open your app.`);
    const { backup: _backup, ...result } = installed;
    return {
      ...result,
      framework,
      template,
      files: files.map((file) => ({ path: file, status: "new" })),
      config: setup.config,
      packages,
      ...(setup.snippets.length > 0 ? { mcpSnippets: setup.snippets } : {}),
    };
  } finally {
    await rm(staging, { recursive: true, force: true });
  }
}

/** Every file in a folder, with forward slashes. */
async function filesIn(root: string): Promise<string[]> {
  const entries = await readdir(root, { recursive: true, withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile())
    .map((entry) =>
      path.relative(root, path.join(entry.parentPath, entry.name)).split(path.sep).join("/"),
    )
    .sort();
}

/** Takes the font packages the starter came with out when the theme uses others. */
export async function dropPackages(root: string, names: string[]): Promise<void> {
  if (names.length === 0) return;
  const file = path.join(root, "package.json");
  const pkg = JSON.parse(await readFile(file, "utf8")) as { dependencies: Record<string, string> };
  for (const name of names) delete pkg.dependencies[name];
  await writeFile(file, `${JSON.stringify(pkg, null, 2)}\n`);
}
