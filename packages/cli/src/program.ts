import { Command } from "commander";
import { cliVersion } from "./version";

/** Builds the `kolam` command line. Commands are added here as they ship. */
export function createProgram(version = cliVersion()): Command {
  return new Command()
    .name("kolam")
    .description("Add Kolam components, blocks and themes to your app.")
    .version(version, "-v, --version", "Print the CLI version.")
    .helpOption("-h, --help", "Show help.")
    .showHelpAfterError("Run kolam --help to see the commands.");
}

export async function run(argv: readonly string[]): Promise<void> {
  const program = createProgram();
  if (argv.length <= 2) {
    program.outputHelp();
    return;
  }
  await program.parseAsync([...argv]);
}
