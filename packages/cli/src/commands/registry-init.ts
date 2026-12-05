import { spawn } from "node:child_process";
import { mkdir, readdir, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { confirm, isCancel, text } from "@clack/prompts";
import { isKolamError, KolamError } from "@kolamui/registry";
import {
  defaultAnswers,
  namespaceProblem,
  type StarterAnswers,
  type StarterKind,
  type StarterPrimitives,
  starterFiles,
  starterNames,
  starterSteps,
} from "../author/starter";
import type { Context } from "../context";
import { createOutput } from "../output";
import type { PackageManager } from "../project/detect";
import { askAll, Cancelled } from "../prompts";
import { add } from "./add";

export interface RegistryInitOptions {
  namespace?: string;
}

const kebab = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

async function exists(file: string): Promise<boolean> {
  return stat(file).then(
    () => true,
    () => false,
  );
}

/** The package manager the starter was run with (npx, pnpm dlx, yarn dlx, bunx), else npm. */
export function launchingManager(env: Context["env"]): PackageManager {
  const agent = env.npm_config_user_agent ?? "";
  for (const manager of ["pnpm", "yarn", "bun"] as const) {
    if (agent.startsWith(`${manager}/`)) return manager;
  }
  return "npm";
}

function runInstall(root: string, manager: PackageManager): Promise<boolean> {
  return new Promise((resolve) => {
    const child = spawn(manager, ["install"], {
      cwd: root,
      stdio: ["ignore", process.stderr, process.stderr],
      shell: process.platform === "win32",
    });
    child.on("error", () => resolve(false));
    child.on("close", (code) => resolve(code === 0));
  });
}

/** The first question; a field message explains a namespace that can't be used and asks again. */
export const namespaceQuestion = { message: "Namespace", placeholder: "@acme" } as const;

async function askNamespace(): Promise<string> {
  const answer = await text({
    ...namespaceQuestion,
    validate: (value) => namespaceProblem(value ?? ""),
  });
  if (isCancel(answer)) throw new Cancelled();
  return String(answer).trim();
}

/**
 * `kolam registry init`: scaffolds a registry project in `<name>-ui/` with items, previews, docs,
 * checks and a build, then adds the Kolam items its previews use and installs dependencies.
 */
export async function registryInit(ctx: Context, options: RegistryInitOptions): Promise<unknown> {
  const { out } = ctx;
  const ask = ctx.interactive && !ctx.options.yes;
  let namespace = options.namespace?.trim();
  if (namespace !== undefined) {
    const problem = namespaceProblem(namespace);
    if (problem) {
      throw new KolamError("E_VALIDATION", `--namespace: ${problem}`, {
        fields: [{ path: "namespace", message: problem }],
      });
    }
  }
  if (!namespace) {
    if (ask) {
      namespace = await askNamespace();
    } else {
      const folder = path.basename(ctx.cwd);
      if (!kebab.test(folder)) {
        throw new KolamError(
          "E_VALIDATION",
          `Pass --namespace, such as --namespace @acme. The folder name ${folder} isn't kebab-case, so it can't be the namespace.`,
          { fields: [{ path: "namespace", message: "Pass --namespace @scope." }] },
        );
      }
      namespace = `@${folder}`;
    }
  }

  let answers: StarterAnswers = defaultAnswers(namespace);
  if (ask) {
    const picked = await askAll(starterSteps());
    answers = {
      namespace,
      kind: picked.kind as StarterKind,
      primitives: picked.primitives as StarterPrimitives,
      icons: picked.icons as string,
      docs: picked.docs === "yes",
    };
  }

  const { folder } = starterNames(namespace);
  const root = path.join(ctx.cwd, folder);
  const present = await readdir(root).catch(() => [] as string[]);
  if (present.length > 0) {
    const message = `${folder} isn't empty.`;
    if (!ask) {
      throw new KolamError(
        "E_CONFIRM_REQUIRED",
        `${message} Run without --yes to add the starter to it, or pick an empty folder.`,
      );
    }
    const yes = await confirm({
      message: `${message} Add the starter files to it? Files already there stay as they are.`,
      initialValue: false,
    });
    if (isCancel(yes) || !yes) throw new Cancelled();
  }

  const files = await starterFiles(answers, ctx.version);
  const written: string[] = [];
  const kept: string[] = [];
  for (const [file, content] of Object.entries(files)) {
    const target = path.join(root, file);
    if (await exists(target)) {
      kept.push(file);
      continue;
    }
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, content);
    written.push(file);
  }
  out.ok(`Created ${folder} with ${written.length} ${written.length === 1 ? "file" : "files"}`);
  for (const file of kept) out.warn(`Kept your ${file}`);

  // The previews render with Kolam's own card and badge, added like in any project.
  let added: string[] = [];
  if (answers.kind !== "themes") {
    const quiet = createOutput({ json: false, stdout: { write: () => true } });
    try {
      await add(
        {
          ...ctx,
          cwd: root,
          out: quiet,
          interactive: false,
          options: { ...ctx.options, cwd: root, json: false, yes: true },
        },
        {},
        ["card", "badge"],
      );
      added = ["card", "badge"];
    } catch (error) {
      if (!isKolamError(error)) throw error;
      out.warn(
        `Couldn't add card and badge: ${error.message} Run npx kolamui add card badge in ${folder}.`,
      );
    }
  }

  const manager = launchingManager(ctx.env);
  const installed = await runInstall(root, manager);
  if (installed) out.ok("Installed dependencies");
  else out.warn(`Couldn't install dependencies. Run ${manager} install in ${folder}.`);
  out.line(`Next: cd ${folder} && npx kolamui dev`);

  return {
    folder,
    namespace,
    kind: answers.kind,
    primitives: answers.primitives,
    icons: answers.icons,
    docs: answers.docs,
    files: written,
    kept,
    added,
    installed,
  };
}
