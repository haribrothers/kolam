import { Command, Option } from "commander";
import { add } from "./commands/add";
import { build } from "./commands/build";
import { check } from "./commands/check";
import { dev } from "./commands/dev";
import { diff } from "./commands/diff";
import { docs } from "./commands/docs";
import { doctor } from "./commands/doctor";
import { iconsAddPack, iconsCheck, iconsUse } from "./commands/icons";
import { illustrationsAddPack } from "./commands/illustrations";
import { init } from "./commands/init";
import { list } from "./commands/list";
import { migratePrimitives } from "./commands/migrate";
import type { MigrateShadcnOptions } from "./commands/migrate-shadcn";
import { motionNew } from "./commands/motion";
import { registryInit } from "./commands/registry-init";
import { remove } from "./commands/remove";
import { restore } from "./commands/restore";
import { search } from "./commands/search";
import { telemetry } from "./commands/telemetry";
import { themeAdd, themeList, themeSet } from "./commands/theme";
import { update } from "./commands/update";
import { type Context, createContext, type GlobalOptions } from "./context";
import { mcp } from "./mcp/command";
import { asKolamError, type Envelope, errorEnvelope } from "./output";
import { sendTelemetry } from "./telemetry";
import { cliVersion } from "./version";

type Handler<O> = (ctx: Context, options: O, args: string[]) => Promise<unknown>;

/**
 * Runs a command with the global flags: errors become a ✖ line (or the JSON envelope) and an exit
 * code, `--json` prints one envelope, and `--strict` turns warnings into exit 1.
 */
function action<O extends object>(name: string, handler: Handler<O>) {
  return async function (this: Command, ...rest: unknown[]) {
    const command = rest[rest.length - 1] as Command;
    const globals = command.optsWithGlobals() as GlobalOptions & O;
    const args = rest.slice(0, -2).flat() as string[];
    const ctx = createContext(globals);
    const started = performance.now();
    try {
      const result = await handler(ctx, globals, args);
      if (ctx.options.json) {
        const envelope: Envelope = { ok: true, command: name, cliVersion: ctx.version, result };
        process.stdout.write(`${JSON.stringify(envelope)}\n`);
      }
      if (ctx.options.strict && ctx.out.warnings > 0) process.exitCode = 1;
    } catch (error) {
      const known = asKolamError(error);
      if (!known) throw error;
      if (ctx.options.json) {
        const envelope = errorEnvelope(name, ctx.version, known);
        const attached = (known as { result?: unknown }).result;
        if (attached !== undefined) envelope.result = attached;
        process.stdout.write(`${JSON.stringify(envelope)}\n`);
      } else {
        ctx.out.fail(known.message);
      }
      process.exitCode = known.exitCode;
    } finally {
      await sendTelemetry({
        command: name,
        cliVersion: ctx.version,
        durationMs: Math.round(performance.now() - started),
        exitCode: Number(process.exitCode ?? 0),
      });
    }
  };
}

/** Builds the `kolam` command line. */
export function createProgram(version = cliVersion()): Command {
  const program = new Command()
    .name("kolam")
    .description("Add Kolam components, blocks and themes to your app.")
    .version(version, "-v, --version", "Print the CLI version.")
    .helpOption("-h, --help", "Show help.")
    .showHelpAfterError("Run kolam --help to see the commands.")
    .option("--cwd <path>", "Run in another folder.")
    .option("--json", "Print one JSON result on stdout.")
    .option("-y, --yes", "Take the defaults and don't ask.")
    .option("--strict", "Treat warnings as errors.")
    .option("--verbose", "Print each registry request and its timing.")
    .option("--registry <url>", "Use another Kolam registry for this run (alpha testing).");

  program
    .command("init")
    .description("Set up Kolam in this project.")
    .addOption(new Option("--primitives <primitives>", "base-ui or radix."))
    .option("--theme <theme>", "A built-in theme id.")
    .option("--icons <library>", "Icon library.")
    .option("--layout <style>", "flat or inset.")
    .option("--density <density>", "compact, default or comfortable.")
    .option("--radius <radius>", "none, sm, md, lg or full.")
    .option("--look <look>", "flat, glass, brutal, material or enterprise.")
    .option(
      "--font <fonts>",
      "Heading, body and code fonts as <heading>/<body>/<code>, such as fraunces/inter/jetbrains-mono.",
    )
    .option("--motion <scheme>", "standard, expressive, calm, snappy or productive.")
    .option("--ai <tools>", "Comma-separated AI tool ids.")
    .option("--no-ai", "Write no AI tool files.")
    .option("-t, --template <name>", "Start a new app from a template, or add it to this project.")
    .option("--framework <framework>", "With -t in an empty folder: next or vite.")
    .action(action("init", init));

  program
    .command("add")
    .description("Add items from a registry.")
    .argument("<items...>", "Item names, such as button or @acme/card.")
    .option("--dry-run", "Show what would change without writing.")
    .option("--allow-packages", "Allow npm packages from non-Kolam registries under --yes.")
    .option("--no-tui", "Ask about each conflict in turn instead of the full-screen merge view.")
    .addOption(
      new Option("--prefer <side>", "Resolve conflicts with yours or registry.").choices([
        "yours",
        "registry",
      ]),
    )
    .option("--ai <tools>", "With add skill: comma-separated AI tool ids to write the skill for.")
    .action(action("add", add));

  program
    .command("update")
    .description("Take the newest version of installed items, merging with your edits.")
    .argument("[items...]", "Item names; all installed items when left out.")
    .option("--allow-packages", "Allow npm packages from non-Kolam registries under --yes.")
    .option("--no-tui", "Ask about each conflict in turn instead of the full-screen merge view.")
    .addOption(
      new Option("--prefer <side>", "Resolve conflicts with yours or registry.").choices([
        "yours",
        "registry",
      ]),
    )
    .action(action("update", update));

  program
    .command("diff")
    .description("Show what changed upstream in installed items. Never writes files.")
    .argument("[items...]", "Item names; all installed items when left out.")
    .option("--exit-code", "Exit 1 when any installed item has a newer version.")
    .action(action("diff", diff));

  program
    .command("restore")
    .description("Put back the files from a backup in .kolam/backup.")
    .argument("[target]", "A backup timestamp or an item name; the newest backup when left out.")
    .action(action("restore", restore));

  program
    .command("remove")
    .description("Back up and delete installed items.")
    .argument("<items...>", "Item names.")
    .option("--dry-run", "Show the files that would be deleted.")
    .action(action("remove", remove));

  program.command("list").description("List installed items.").action(action("list", list));

  program
    .command("search")
    .description("Search Kolam and the registries in kolam.json.")
    .argument("<query...>", "Words to look for.")
    .option("--kind <kind>", "Only items of this kind.")
    .option("--limit <n>", "At most this many results (default 20).")
    .option("--all", "Include deprecated items.")
    .action(action("search", search));

  program
    .command("doctor")
    .description("Check kolam.json, aliases, the theme block and installed items.")
    .option("--fix", "Add a missing kolam version to kolam.json.")
    .action(action("doctor", doctor));

  program
    .command("mcp")
    .description("Start the Kolam MCP server for coding agents, over stdio.")
    .option("--read-only", "Offer only the tools that read; none writes files.")
    .action(action("mcp", mcp));

  program
    .command("telemetry")
    .description("Turn usage data on or off, or check it.")
    .argument("[action]", "on, off or status.")
    .action(action("telemetry", telemetry));

  const migrate = program
    .command("migrate")
    .description("Move the project to other primitives, or from shadcn/ui to Kolam.");
  migrate
    .command("primitives")
    .description("Rewrite installed core items to the other primitives.")
    .requiredOption("--to <primitives>", "radix or base-ui.")
    .action(action("migrate primitives", migratePrimitives));
  migrate
    .command("from-shadcn")
    .description("Move a shadcn/ui project to Kolam: plan, choose per component, convert, undo.")
    .option("--dry-run", "Print the plan and write nothing.")
    .option("--allow-dirty", "Run with uncommitted changes in git.")
    .option(
      "--replace <components>",
      "Comma-separated shadcn/ui components to replace without asking.",
    )
    .option("--keep <components>", "Comma-separated shadcn/ui components to keep without asking.")
    .option("--no-tui", "Show diffs as plain text instead of the full-screen view.")
    .action(
      action("migrate from-shadcn", async (ctx, options: MigrateShadcnOptions) =>
        (await import("./commands/migrate-shadcn")).migrateFromShadcn(ctx, options),
      ),
    );

  const theme = program.command("theme").description("Manage the project's theme.");
  theme
    .command("add")
    .description("Use a built-in theme, or add one for part of the page with --scoped.")
    .argument("<id>", "A built-in theme id.")
    .option("--scoped", 'Add a [data-theme="<id>"] block instead of replacing the theme.')
    .action(action("theme add", themeAdd));
  theme
    .command("list")
    .description("List the built-in themes.")
    .action(action("theme list", themeList));
  theme
    .command("set")
    .description(
      "Change the theme's accent, neutral, primary, radius or fonts (font=<heading>/<body>/<code>); every colour is rebuilt from them. indic=off drops the Noto Devanagari and Tamil fallbacks, indic=on adds them back. motion=<scheme> sets the motion scheme and look=<id> the look.",
    )
    .argument("<settings...>", "key=value pairs, such as accent=#2F6FB0 neutral=slate.")
    .option(
      "--scoped",
      'With look=<id>, add a [data-look="<id>"] block instead of changing the look.',
    )
    .action(action("theme set", themeSet));

  const icons = program
    .command("icons")
    .description("Choose the project's icon pack, check the icons it uses, or add your own SVGs.");
  icons
    .command("use")
    .description(
      "Draw every icon with another pack: sets iconLibrary in kolam.json and installs the pack.",
    )
    .argument("<pack>", "lucide, phosphor, tabler, heroicons, remix or hugeicons.")
    .action(action("icons use", iconsUse));
  icons
    .command("check")
    .description(
      "Count the icon names your source uses and warn about each one the pack doesn't have.",
    )
    .action(action("icons check", iconsCheck));
  icons
    .command("add-pack")
    .description(
      "Turn a folder of 24 × 24 SVGs into an icon pack: one icon per file, named after it, in currentColor.",
    )
    .argument("<dir>", "The folder of SVG files.")
    .requiredOption("--name <name>", "The pack's name, such as brand.")
    .option("--fallback <pack>", "The pack for names yours doesn't have (default lucide).")
    .action(action("icons add-pack", iconsAddPack));

  const illustrations = program
    .command("illustrations")
    .description("Draw your own SVGs through the Illustration component.");
  illustrations
    .command("add-pack")
    .description(
      "Turn a folder of SVGs into illustrations named <pack>/<file>, cleaned, with colours mapped to foreground, accent and faint-foreground.",
    )
    .argument("<dir>", "The folder of SVG files.")
    .requiredOption("--name <name>", "The pack's name, such as brand.")
    .option("--keep-colours", "Keep the colours as drawn instead of mapping them to the theme.")
    .action(action("illustrations add-pack", illustrationsAddPack));

  const motion = program.command("motion").description("Add motion presets of your own.");
  motion
    .command("new")
    .description(
      "Scaffold a motion preset: its CSS on the motion tokens with a reduced-motion form, and the file that names it.",
    )
    .argument("<name>", "The preset's name, such as drop-in.")
    .option("--dry-run", "Show what would be written without writing.")
    .action(action("motion new", motionNew));

  // Registry authoring: start a registry, preview, document, check and build it.
  const registry = program.command("registry").description("Start and manage your own registry.");
  registry
    .command("init")
    .description("Scaffold a registry project with previews, docs, checks and a build.")
    .option("--namespace <scope>", "The registry's scope, such as @acme.")
    .action(action("registry init", registryInit));
  program
    .command("dev")
    .description("Preview every registry item in light, dark, every size and state.")
    .option("--port <port>", "Port for the preview site (default 4400).")
    .action(action("dev", dev));
  program
    .command("docs")
    .description("Write a docs page for each registry item, with props read from its types.")
    .action(action("docs", docs));
  program
    .command("check")
    .description(
      "Check registry items for accessibility, tokens, primitives and secrets, or an app's own motion presets and effects.",
    )
    .option("--strict-status", "Every item needs an explicit status.")
    .action(action("check", check));
  program
    .command("build")
    .description("Build registry JSON from kolam-registry.json, ready to host anywhere.")
    .option("--include-internal", "Build internal items too (staging).")
    .option("--out <dir>", "Where to write the built files (default public/r).")
    .option("--strict-status", "Every item needs an explicit status.")
    .action(action("build", build));

  return program;
}

export async function run(argv: readonly string[]): Promise<void> {
  const program = createProgram();
  if (argv.length <= 2) {
    program.outputHelp();
    return;
  }
  await program.parseAsync([...argv]);
}
