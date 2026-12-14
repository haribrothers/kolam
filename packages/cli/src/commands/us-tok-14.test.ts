import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { KolamError } from "@kolamui/registry";
import {
  builtInLook,
  generateLookBlock,
  generateThemeBlock,
  type Look,
  tokens,
} from "@kolamui/tokens";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Context } from "../context";
import { createOutput } from "../output";

const answers: unknown[] = [];
const asked: { message: string; initialValue?: unknown }[] = [];
const added: string[] = [];
let missingEffects: string[] = [];
let offline = false;

vi.mock("@clack/prompts", () => ({
  confirm: (options: { message: string; initialValue?: unknown }) => {
    asked.push(options);
    return Promise.resolve(answers.shift());
  },
  isCancel: () => false,
}));

// `kolam add <effect>` reaches a registry; here it records the effect, or fails as a registry
// without it does.
vi.mock("./add", () => ({
  add: (_ctx: unknown, _options: unknown, refs: string[]) => {
    const [name] = refs;
    if (name && missingEffects.includes(name)) {
      return Promise.reject(new KolamError("E_NOT_FOUND", `We couldn't find ${name}.`));
    }
    if (offline) {
      return Promise.reject(
        new KolamError("E_REGISTRY", "Couldn't reach the registry at https://kolamui.com/r."),
      );
    }
    added.push(...refs);
    return Promise.resolve({ items: refs });
  },
}));

const { themeAdd, themeSet } = await import("./theme");
const { withLookBlock } = await import("./look");

let dir: string;
let printed: string;
const css = "src/app/globals.css";

function context(interactive: boolean, yes = false, json = false): Context {
  printed = "";
  return {
    cwd: dir,
    options: yes ? { yes: true } : json ? { json: true } : {},
    out: createOutput({ json, stdout: { write: (text: string) => (printed += text) } }),
    env: {},
    interactive,
    version: "1.0.0",
  };
}

const look = (id: string): Look => builtInLook(tokens, id) as Look;
const readCss = () => readFile(path.join(dir, css), "utf8");
const readConfig = async () => JSON.parse(await readFile(path.join(dir, "kolam.json"), "utf8"));
const themeBlock = generateThemeBlock(tokens, { theme: "kolam", style: "flat" });
const start = `@import "tailwindcss";\n${themeBlock}\n.app { color: red; }\n`;

async function setUp(config: Record<string, unknown> = {}) {
  await writeFile(
    path.join(dir, "kolam.json"),
    JSON.stringify({ primitives: "base-ui", theme: "kolam", tailwind: { css }, ...config }),
  );
}

beforeEach(async () => {
  answers.length = 0;
  asked.length = 0;
  added.length = 0;
  missingEffects = [];
  offline = false;
  dir = await mkdtemp(path.join(tmpdir(), "kolam-look-"));
  await setUp();
  await writeFile(
    path.join(dir, "package.json"),
    JSON.stringify({
      dependencies: { "@fontsource-variable/geist": "^5", "@fontsource-variable/geist-mono": "^5" },
    }),
  );
  await mkdir(path.join(dir, "src/app"), { recursive: true });
  await writeFile(path.join(dir, css), start);
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe("US-TOK-20 and US-TOK-21 glass chrome and backdrop hints in the project", () => {
  it("writes the scroll-linked chrome and the hint rules into the look block, and Flat removes them", async () => {
    answers.push(false);
    await themeSet(context(true), {}, ["look=glass"]);
    const text = await readCss();
    const block = text.slice(text.indexOf("/* kolam:look glass */"), text.indexOf(".app"));
    expect(block).toContain('@property --chrome-alpha {\n  syntax: "<percentage>";');
    expect(block).toContain("animation-timeline: scroll(root);");
    expect(block).toContain('[data-chrome="nearest"] {\n    animation-timeline: scroll(nearest);');
    expect(block).toContain(
      '[data-backdrop="dark"] [data-float] {\n  --float-bg: rgb(0 0 0 / 0.34);',
    );
    // Light text for a dark backdrop comes from the look block; the theme block never reads hints.
    expect(block).toContain("--foreground: rgb(250 250 249);");
    const theme = text.slice(text.indexOf("/* kolam:theme"), text.indexOf("/* kolam:theme end */"));
    expect(theme).not.toContain("data-backdrop");
    answers.push(false);
    await themeSet(context(true), {}, ["look=flat"]);
    const flat = await readCss();
    expect(flat).not.toContain("--chrome-alpha");
    expect(flat).not.toContain("animation-timeline");
    expect(flat).not.toContain("data-backdrop");
  });
});

describe("US-TOK-14 kolam theme set look=<id>", () => {
  it("writes the look block after the theme block, sets kolam.json and says so", async () => {
    answers.push(false);
    await themeSet(context(true), {}, ["look=glass"]);
    const text = await readCss();
    const block = generateLookBlock(look("glass")).trimEnd();
    expect(text).toBe(
      `@import "tailwindcss";\n${themeBlock.trimEnd()}\n${block}\n\n.app { color: red; }\n`,
    );
    expect(text.indexOf("/* kolam:look glass */")).toBeGreaterThan(
      text.indexOf("/* kolam:theme end */"),
    );
    expect((await readConfig()).look).toBe("glass");
    expect(printed).toContain("✔ Set look to Glass.");
  });

  it("asks once in a terminal and on a yes sets the scheme and adds the effect", async () => {
    answers.push(true);
    const result = (await themeSet(context(true), {}, ["look=material"])) as Record<
      string,
      unknown
    >;
    expect(asked).toEqual([
      {
        message:
          "Material-style suggests the expressive motion scheme and the ripple effect. Apply them? (Y/n)",
        initialValue: true,
      },
    ]);
    expect((await readConfig()).motion).toEqual({ scheme: "expressive" });
    expect(await readCss()).toContain("--k-duration-base: 280ms;");
    expect(added).toEqual(["ripple"]);
    expect(result).toMatchObject({ look: "material", motionScheme: "expressive" });
    expect(result.suggestions).toEqual([
      {
        setting: "motion",
        value: "expressive",
        command: "kolam theme set motion=expressive",
        applied: true,
      },
      { setting: "effect", value: "ripple", command: "kolam add ripple", applied: true },
    ]);
  }, 20_000); // It writes the theme and adds the effect files, which is slow on a shared CI machine.

  it("asks the Glass question word for word, and on a no changes nothing else", async () => {
    answers.push(false);
    await themeSet(context(true), {}, ["look=glass"]);
    expect(asked[0]?.message).toBe(
      "Glass suggests the expressive motion scheme and the specular effect. Apply them? (Y/n)",
    );
    expect((await readConfig()).motion).toBeUndefined();
    expect(added).toEqual([]);
    expect(await readCss()).toContain("--k-duration-base: 200ms;");
  });

  it("applies the rest and names an effect the registry doesn't have yet", async () => {
    missingEffects = ["specular"];
    answers.push(true);
    const result = (await themeSet(context(true), {}, ["look=glass"])) as {
      suggestions: { value: string; applied: boolean }[];
    };
    expect((await readConfig()).motion).toEqual({ scheme: "expressive" });
    expect(printed).toContain(
      "The specular effect isn't in the registry yet. Add it later: npx kolamui add specular",
    );
    expect(result.suggestions.map((s) => [s.value, s.applied])).toEqual([
      ["expressive", true],
      ["specular", false],
    ]);
  });

  it("keeps the look when the registry can't be reached for a suggested effect", async () => {
    offline = true;
    answers.push(true);
    await themeSet(context(true), {}, ["look=glass"]);
    expect(await readCss()).toContain("/* kolam:look glass */");
    expect(printed).toContain(
      "The specular effect wasn't added: Couldn't reach the registry at https://kolamui.com/r. Add it later: npx kolamui add specular",
    );
  });

  it.each([
    ["--yes", () => context(true, true)],
    ["no terminal", () => context(false)],
  ])("with %s applies no suggestion and prints each with its command", async (_name, ctx) => {
    await themeSet(ctx(), {}, ["look=enterprise"]);
    expect(asked).toEqual([]);
    expect(printed).toContain("✔ Set look to Enterprise-sharp.");
    expect(printed).toContain("Enterprise-sharp suggests radius none: kolam theme set radius=none");
    expect(printed).toContain(
      "Enterprise-sharp suggests the productive motion scheme: kolam theme set motion=productive",
    );
    const config = await readConfig();
    expect(config.radius).toBeUndefined();
    expect(config.motion).toBeUndefined();
    expect(config.theme).toBe("kolam");
  });

  it("adds look, motionScheme and suggestions to --json", async () => {
    const result = await themeSet(context(false, false, true), {}, ["look=brutal"]);
    expect(result).toMatchObject({
      look: "brutal",
      css,
      motionScheme: "standard",
      suggestions: [
        {
          setting: "motion",
          value: "snappy",
          command: "kolam theme set motion=snappy",
          applied: false,
        },
      ],
    });
    expect(printed).toBe("");
  });

  it("removes the block with look=flat, leaving the file as it was", async () => {
    await themeSet(context(false), {}, ["look=brutal"]);
    await themeSet(context(false), {}, ["look=flat"]);
    expect(await readCss()).toBe(start);
    expect((await readConfig()).look).toBe("flat");
    expect(printed).toContain("✔ Set look to Flat.");
  });

  it("appends a [data-look] block with --scoped and leaves kolam.json alone", async () => {
    const before = await readConfig();
    await themeSet(context(false), { scoped: true }, ["look=brutal"]);
    const text = await readCss();
    expect(text).toContain(generateLookBlock(look("brutal"), { scoped: true }).trimEnd());
    expect(text.trimEnd().endsWith("/* kolam:look-scoped end */")).toBe(true);
    expect(text).not.toContain("/* kolam:look brutal */");
    expect(await readConfig()).toEqual(before);
  });

  it("refuses an unknown look with E_VALIDATION, listing the looks there are", async () => {
    await writeFile(
      path.join(dir, "kolam.lock"),
      JSON.stringify({
        lockfileVersion: 1,
        items: {
          neon: { version: "1.0.0", registry: "acme", kind: "look", files: {} },
          button: { version: "1.0.0", registry: "kolam", files: {} },
        },
      }),
    );
    const before = await readCss();
    const error = await themeSet(context(false), {}, ["look=chrome"]).catch((e) => e);
    expect(error).toMatchObject({
      code: "E_VALIDATION",
      message:
        "There's no look called chrome. Use flat, glass, brutal, material, enterprise or neon.",
    });
    expect(await readCss()).toBe(before);
  });

  it("refuses look= on a Studio theme like the other settings", async () => {
    await setUp({ theme: "studio:abc123" });
    await expect(themeSet(context(false), {}, ["look=glass"])).rejects.toMatchObject({
      code: "E_VALIDATION",
      message: expect.stringContaining("This project uses the Studio theme studio:abc123."),
    });
  });

  it("keeps the look block through kolam theme add, so its tints follow the new theme", async () => {
    await themeSet(context(false), {}, ["look=glass"]);
    await themeAdd(context(false), {}, ["peacock"]);
    const text = await readCss();
    expect(text).toContain("/* kolam:theme peacock */");
    expect(text).toContain(generateLookBlock(look("glass")).trimEnd());
    expect(text.indexOf("/* kolam:look glass */")).toBeGreaterThan(
      text.indexOf("/* kolam:theme end */"),
    );
    expect((await readConfig()).look).toBe("glass");
  });

  it("turns glass solid everywhere when the theme becomes high contrast", async () => {
    await themeSet(context(false), {}, ["look=glass"]);
    await themeAdd(context(false), {}, ["high-contrast"]);
    expect(await readCss()).toContain(generateLookBlock(look("glass"), { solid: true }).trimEnd());
  });

  it("keeps the look block when the radius changes after it, so corners follow the radius", async () => {
    await themeSet(context(false), {}, ["look=glass"]);
    await themeSet(context(false), {}, ["radius=lg"]);
    const text = await readCss();
    expect(text).toContain(generateLookBlock(look("glass")).trimEnd());
    expect(text).toContain("--k-radius-pill: 9999px;");
    expect(text).toContain("--k-radius-md: 12px;");
    expect((await readConfig()).radius).toBe("lg");
    // The look's corners point at the radius tokens, never at a value of their own.
    expect(look("glass").tokens["--button-radius"]).toBe("var(--radius-pill)");
  });

  it("refuses --scoped without a look", async () => {
    await expect(
      themeSet(context(false), { scoped: true }, ["accent=#2F6FB0"]),
    ).rejects.toMatchObject({ code: "E_VALIDATION" });
  });
});

describe("US-TOK-14 the look block in a CSS file", () => {
  it("adds and removes the block without touching anything else", () => {
    const glass = withLookBlock(start, look("glass"), "kolam");
    expect(withLookBlock(glass, null, "kolam")).toBe(start);
    expect(withLookBlock(start, null, "kolam")).toBe(start);
    expect(withLookBlock(glass, look("brutal"), "kolam")).toBe(
      withLookBlock(start, look("brutal"), "kolam"),
    );
  });
});
