import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { motionPresets } from "@kolamui/motion";
import { checkMotionPreset, motionPresetFiles } from "@kolamui/registry";
import { builtInMotionPresets } from "@kolamui/schema";
import reference from "kolamui/reference.json" with { type: "json" };
import { describe, expect, it } from "vitest";
import { type CliDefinitions, cliReferenceModel } from "./cli-reference";
import { ownPresetModel, springPresetExample } from "./motion-docs";

const siteFile = (name: string) =>
  readFileSync(fileURLToPath(new URL(`./motion/${name}`, import.meta.url)), "utf8");

describe("US-MOT-14", () => {
  const files = motionPresetFiles("drop-in");
  const model = ownPresetModel(reference.motionPreset);

  it("the docs' code samples are the files kolam motion new writes", () => {
    expect(model.create.code).toBe("npx kolamui motion new drop-in");
    expect(model.css).toEqual({
      title: "lib/motion/drop-in.css",
      code: files.css.content.trimEnd(),
      language: "css",
    });
    expect(model.module).toEqual({
      title: "lib/motion/drop-in.ts",
      code: files.module.content.trimEnd(),
      language: "ts",
    });
    expect(model.use.code).toContain('import "@/lib/motion/drop-in"');
    expect(model.use.code).toContain('<Motion preset="drop-in">');
  });

  it("the site's own example preset is those two files, unedited", () => {
    expect(siteFile("drop-in.css")).toBe(files.css.content);
    expect(siteFile("drop-in.ts")).toBe(files.module.content);
  });

  it("the Checks sample is what kolam check says about that preset", () => {
    expect(model.check.code.split("\n")).toEqual([
      "$ npx kolamui check",
      "✖ Preset slide-down has no reduced-motion form.",
      "! slide-down.css:14 uses 300ms. Use --duration-slow.",
    ]);
  });

  it("the spring sample passes the check: it names its reduced form and needs no CSS", () => {
    const content = `import { defineMotionPreset } from "@kolamui/motion";\nexport default ${springPresetExample}\n`;
    expect(
      checkMotionPreset({
        name: "wobble",
        module: { file: "wobble.ts", content },
      }),
    ).toEqual({
      name: "wobble",
      errors: [],
      durations: [],
    });
  });

  it("the built-in names the CLI and registry refuse are the motion package's presets", () => {
    expect([...builtInMotionPresets].sort()).toEqual(Object.keys(motionPresets).sort());
  });

  it("the CLI reference lists kolam motion new with its usage", () => {
    const model = cliReferenceModel(reference as unknown as CliDefinitions, {
      environment: "production",
    });
    const commands = model.sections.flatMap((section) => section.commands);
    expect(commands.find((command) => command.name === "kolam motion new")).toMatchObject({
      id: "kolam-motion-new",
      usage: "kolam motion new [options] <name>",
    });
  });
});
