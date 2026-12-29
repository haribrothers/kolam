import reference from "kolamui/reference.json" with { type: "json" };
import { describe, expect, it } from "vitest";
import {
  type CliDefinitions,
  type CommandDefinition,
  cliReferenceModel,
  commandId,
} from "./cli-reference";

const definitions = reference as unknown as CliDefinitions;
const names = (model: ReturnType<typeof cliReferenceModel>) =>
  model.sections.flatMap((section) => section.commands.map((command) => command.name));

const command = (name: string): CommandDefinition => ({
  name,
  usage: `kolam ${name} [options]`,
  description: `Runs ${name}.`,
  arguments: [],
  options: [],
  group: false,
});

describe("US-CLI-53", () => {
  it("lists every command the CLI defines, each with its usage and description", () => {
    const model = cliReferenceModel(definitions, { environment: "staging" });
    const runnable = definitions.commands.filter((entry) => !entry.group);
    expect(names(model).sort()).toEqual(runnable.map((entry) => `kolam ${entry.name}`).sort());
    for (const section of model.sections) {
      for (const entry of section.commands) {
        expect(entry.usage.startsWith(entry.name)).toBe(true);
        expect(entry.description.length).toBeGreaterThan(0);
      }
    }
    expect(commandId("add")).toBe("kolam-add");
    expect(commandId("migrate from-shadcn")).toBe("kolam-migrate-from-shadcn");
  });

  it("fails the build for a command without a section, or a note for a flag the CLI lost", () => {
    expect(() =>
      cliReferenceModel(
        { ...definitions, commands: [...definitions.commands, command("brand-new")] },
        { environment: "staging" },
      ),
    ).toThrow(/no section for kolam brand-new/);
    expect(() =>
      cliReferenceModel(
        {
          ...definitions,
          commands: definitions.commands.map((entry) =>
            entry.name === "dev" ? { ...entry, options: [] } : entry,
          ),
        },
        { environment: "staging" },
      ),
    ).toThrow(/The CLI has no dev --port/);
  });

  it("lists the global flags, without --registry on the production site", () => {
    const staging = cliReferenceModel(definitions, { environment: "staging" });
    const production = cliReferenceModel(definitions, { environment: "production" });
    const flags = (model: typeof staging) => model.globalFlags.map((flag) => flag.flag).join(" ");
    for (const flag of ["--cwd", "--json", "--yes", "--verbose", "--strict"]) {
      expect(flags(production)).toContain(flag);
    }
    expect(flags(staging)).toContain("--registry");
    expect(flags(production)).not.toContain("--registry");
  });

  it("lists exit codes 0 to 3 with their error codes", () => {
    const { exitCodes } = cliReferenceModel(definitions, { environment: "production" });
    expect(exitCodes.map((row) => row.code)).toEqual([0, 1, 2, 3]);
    expect(exitCodes[0]?.errors).toEqual([]);
    expect(exitCodes[1]?.errors).toContain("E_VALIDATION");
    expect(exitCodes[2]?.errors).toEqual(["E_MERGE_UNRESOLVED"]);
    expect(exitCodes[3]?.errors).toContain("E_FORBIDDEN");
  });

  it("lists the environment variables, the alpha ones only on staging", () => {
    const variables = (environment: "staging" | "production") =>
      cliReferenceModel(definitions, { environment }).environment.map((row) => row.name);
    for (const name of ["GITHUB_TOKEN", "CI", "NO_COLOR", "DO_NOT_TRACK", "KOLAM_TELEMETRY"]) {
      expect(variables("production")).toContain(name);
    }
    expect(variables("staging")).toContain("KOLAM_REGISTRY_URL");
    expect(variables("staging")).toContain("KOLAM_REGISTRY_TOKEN");
    expect(variables("production")).not.toContain("KOLAM_REGISTRY_URL");
    expect(variables("production")).not.toContain("KOLAM_REGISTRY_TOKEN");
  });

  it("leaves out flags of phases that haven't shipped", () => {
    const model = cliReferenceModel(definitions, {
      environment: "production",
      phaseContext: { shippedPhase: 3 },
    });
    expect(names(model)).not.toContain("kolam publish");
    const init = model.sections[0]?.commands.find((entry) => entry.name === "kolam init");
    expect(init?.flags.map((flag) => flag.flag).join(" ")).toContain("--primitives");
    expect(init?.flags.map((flag) => flag.flag).join(" ")).not.toContain("--template");
  });
});
