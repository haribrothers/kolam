import { readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, kolam, project, readJson } from "./support";

afterEach(cleanup);

const css = "src/app/globals.css";
const noto = ["@fontsource-variable/noto-sans-devanagari", "@fontsource-variable/noto-sans-tamil"];
const notoStack = '"Noto Sans Devanagari Variable", "Noto Sans Tamil Variable"';
const editorial = [
  "@fontsource-variable/fraunces",
  "@fontsource-variable/inter",
  "@fontsource-variable/jetbrains-mono",
];

async function initialised() {
  const dir = await project("next-app");
  const run = await kolam(["init", "--yes", "--no-ai"], { cwd: dir });
  expect(run.exitCode).toBe(0);
  return dir;
}

/** The theme block, with each long declaration back on one line, as it reads before wrapping. */
const block = async (dir: string) => {
  const text = (await readFile(path.join(dir, css), "utf8")).replace(/\r\n/g, "\n");
  return text
    .slice(text.indexOf("/* kolam:theme "), text.indexOf("/* kolam:theme end */"))
    .replace(/:\n\s+/g, ": ")
    .replace(/,\n\s+/g, ", ");
};

/** The block's lines that aren't about fonts or the theme's name. */
const withoutFonts = (text: string) =>
  text
    .split("\n")
    .filter((line) => !/font|kolam:theme/.test(line))
    .join("\n");

/** Marks packages as installed in the project's package.json, as a real install would. */
async function installed(dir: string, names: string[]) {
  const file = path.join(dir, "package.json");
  const pkg = JSON.parse(await readFile(file, "utf8"));
  pkg.dependencies = {
    ...pkg.dependencies,
    ...Object.fromEntries(names.map((n) => [n, "^5.0.0"])),
  };
  await writeFile(file, `${JSON.stringify(pkg, null, 2)}\n`);
}

describe("US-TOK-26 kolam theme set font=<heading>/<body>/<code>", () => {
  it("installs the three packages, imports them and writes the three font variables", async () => {
    const dir = await initialised();
    const before = await block(dir);
    const run = await kolam(["theme", "set", "font=fraunces/inter/jetbrains-mono"], { cwd: dir });
    expect(run.exitCode).toBe(0);
    for (const name of editorial) expect(run.installs.join("\n")).toContain(name);
    expect(run.stdout).toContain(
      "✔ Set the fonts: Fraunces for headings, Inter for body and JetBrains Mono for code. Wrote --font-heading, --font-sans and --font-mono in src/app/globals.css.",
    );
    const text = await block(dir);
    expect(text.split("\n").slice(1, 4)).toEqual(editorial.map((name) => `@import "${name}";`));
    expect(text).toContain(
      `--k-font-heading: "Fraunces Variable", "Fraunces", ${notoStack}, ui-serif, serif;`,
    );
    expect(text).toContain(
      `--k-font-sans: "Inter Variable", "Inter", ${notoStack}, system-ui, sans-serif;`,
    );
    expect(text).toContain(
      '--k-font-mono: "JetBrains Mono Variable", "JetBrains Mono", ui-monospace, monospace;',
    );
    // The fonts change; the kolam theme's colours stay exactly as they were.
    expect(withoutFonts(text)).toBe(withoutFonts(before));
    const config = await readJson(path.join(dir, "kolam.json"));
    expect(config.theme).toBe("local:custom");
    expect(config.themeSeed.font).toEqual({
      heading: "Fraunces",
      sans: "Inter",
      mono: "JetBrains Mono",
    });
  });

  it("keeps a role given as -", async () => {
    const dir = await initialised();
    const run = await kolam(["theme", "set", "font=fraunces/-/-"], { cwd: dir });
    expect(run.exitCode).toBe(0);
    expect(run.installs.join("\n")).toContain("@fontsource-variable/fraunces");
    expect(run.installs.join("\n")).not.toContain("@fontsource-variable/inter");
    const config = await readJson(path.join(dir, "kolam.json"));
    expect(config.themeSeed.font).toEqual({
      heading: "Fraunces",
      sans: "Geist",
      mono: "Geist Mono",
    });
    // A later call keeps the heading.
    expect((await kolam(["theme", "set", "font=-/inter/-"], { cwd: dir })).exitCode).toBe(0);
    expect((await readJson(path.join(dir, "kolam.json"))).themeSeed.font).toEqual({
      heading: "Fraunces",
      sans: "Inter",
      mono: "Geist Mono",
    });
  });

  it("refuses a family with no Fontsource package and writes nothing", async () => {
    const dir = await initialised();
    const before = await readFile(path.join(dir, css), "utf8");
    const run = await kolam(["theme", "set", "font=papyrus/inter/-", "--json"], { cwd: dir });
    expect(run.exitCode).toBe(1);
    const { error } = JSON.parse(run.stdout);
    expect(error.code).toBe("E_VALIDATION");
    expect(error.message).toBe(
      "No Fontsource package for papyrus. Pick another font or self-host it by hand.",
    );
    expect(await readFile(path.join(dir, css), "utf8")).toBe(before);
    expect((await readJson(path.join(dir, "kolam.json"))).theme).toBe("kolam");
    expect(run.installs).toEqual([]);
  });

  it("lists the fonts no longer used as unusedPackages and leaves them installed", async () => {
    const dir = await initialised();
    await installed(dir, ["@fontsource-variable/geist", "@fontsource-variable/geist-mono"]);
    const run = await kolam(["theme", "set", "font=fraunces/inter/jetbrains-mono", "--json"], {
      cwd: dir,
    });
    expect(run.exitCode).toBe(0);
    const { result } = JSON.parse(run.stdout);
    expect(result.packages).toEqual(editorial);
    expect(result.unusedPackages).toEqual([
      "@fontsource-variable/geist",
      "@fontsource-variable/geist-mono",
    ]);
    expect(result.seed.font).toEqual({
      heading: "Fraunces",
      sans: "Inter",
      mono: "JetBrains Mono",
    });
    expect(run.installs.join("\n")).not.toMatch(/remove|uninstall/);
  });

  it("is undone by kolam restore", async () => {
    const dir = await initialised();
    const cssBefore = await readFile(path.join(dir, css), "utf8");
    const configBefore = await readFile(path.join(dir, "kolam.json"), "utf8");
    expect(
      (await kolam(["theme", "set", "font=fraunces/inter/jetbrains-mono"], { cwd: dir })).exitCode,
    ).toBe(0);
    expect((await kolam(["restore"], { cwd: dir })).exitCode).toBe(0);
    expect(await readFile(path.join(dir, css), "utf8")).toBe(cssBefore);
    expect(await readFile(path.join(dir, "kolam.json"), "utf8")).toBe(configBefore);
  });

  it("still takes the older sans= and mono=", async () => {
    const dir = await initialised();
    const run = await kolam(["theme", "set", "sans=Inter", "mono=jetbrains-mono"], { cwd: dir });
    expect(run.exitCode).toBe(0);
    expect((await readJson(path.join(dir, "kolam.json"))).themeSeed.font).toEqual({
      sans: "Inter",
      mono: "JetBrains Mono",
    });
    // Headings follow the body font.
    expect(await block(dir)).toContain("--k-font-heading: var(--font-sans);");
  });
});

describe("US-TOK-26 a family outside the curated fonts", () => {
  it("installs it from the Google Fonts list the CLI ships with, by id or family name", async () => {
    const dir = await initialised();
    const run = await kolam(["theme", "set", "font=playfair-display/Rajdhani/-", "--json"], {
      cwd: dir,
    });
    expect(run.exitCode).toBe(0);
    const { result } = JSON.parse(run.stdout);
    expect(result.packages).toEqual(
      expect.arrayContaining(["@fontsource-variable/playfair-display", "@fontsource/rajdhani"]),
    );
    expect(run.installs.join("\n")).toContain("@fontsource/rajdhani");
    expect(result.seed.font).toEqual({
      heading: "Playfair Display",
      sans: "Rajdhani",
      mono: "Geist Mono",
    });
    const text = await block(dir);
    expect(text).toContain('@import "@fontsource-variable/playfair-display";');
    // A static family loads the weights the type scale uses, one stylesheet each.
    for (const weight of [400, 500, 600, 700]) {
      expect(text).toContain(`@import "@fontsource/rajdhani/${weight}.css";`);
    }
    expect(text).toMatch(
      /--k-font-heading: "Playfair Display Variable", "Playfair Display", .*serif;/,
    );
    expect(text).toMatch(/--k-font-sans: "Rajdhani", .*sans-serif;/);
    // The block is rebuilt the same way later, so it reads as unedited.
    expect((await kolam(["theme", "set", "radius=lg", "--yes"], { cwd: dir })).exitCode).toBe(0);
  });

  it("installs it with kolam init --font", async () => {
    const dir = await project("next-app");
    const run = await kolam(["init", "--yes", "--no-ai", "--font", "playfair-display/-/-"], {
      cwd: dir,
    });
    expect(run.exitCode).toBe(0);
    expect(run.installs.join("\n")).toContain("@fontsource-variable/playfair-display");
    expect((await readJson(path.join(dir, "kolam.json"))).themeSeed.font.heading).toBe(
      "Playfair Display",
    );
    expect(await block(dir)).toContain('@import "@fontsource-variable/playfair-display";');
  });
});

describe("US-TOK-26 the Noto fallbacks for Devanagari and Tamil", () => {
  it("ends the heading and body stacks with them and imports their packages", async () => {
    const dir = await initialised();
    const text = await block(dir);
    expect(text).toContain(`--k-font-sans: "Geist Variable", "Geist", ${notoStack}, system-ui`);
    expect(text).not.toMatch(/--k-font-mono: [^;]*Noto/);
    for (const name of noto) expect(text).toContain(`@import "${name}";`);
  });

  it("leaves a script's fallback out when the role's font covers it", async () => {
    const dir = await initialised();
    const run = await kolam(["theme", "set", "font=mukta/mukta/-"], { cwd: dir });
    expect(run.exitCode).toBe(0);
    const text = await block(dir);
    expect(text).toContain(
      '--k-font-sans: "Mukta", "Noto Sans Tamil Variable", system-ui, sans-serif;',
    );
    expect(text).not.toContain("@fontsource-variable/noto-sans-devanagari");
    expect(text).toContain('@import "@fontsource-variable/noto-sans-tamil";');
  });

  it("drops them with indic=off, naming the packages no longer used, and adds them back with indic=on", async () => {
    const dir = await initialised();
    await installed(dir, noto);
    const off = await kolam(["theme", "set", "indic=off", "--json"], { cwd: dir });
    expect(off.exitCode).toBe(0);
    const { result } = JSON.parse(off.stdout);
    expect(result.seed.indic).toBe("off");
    expect(result.unusedPackages).toEqual(noto);
    expect(result.packages).toEqual([]);
    const text = await block(dir);
    expect(text).not.toContain("Noto");
    expect(text).toContain('--k-font-sans: "Geist Variable", "Geist", system-ui, sans-serif;');
    const config = await readJson(path.join(dir, "kolam.json"));
    expect(config.theme).toBe("local:custom");
    expect(config.themeSeed.indic).toBe("off");
    expect(off.installs.join("\n")).not.toMatch(/remove|uninstall/);

    // Later font changes keep the setting.
    expect((await kolam(["theme", "set", "font=-/inter/-"], { cwd: dir })).exitCode).toBe(0);
    expect(await block(dir)).not.toContain("Noto");

    const on = await kolam(["theme", "set", "indic=on"], { cwd: dir });
    expect(on.exitCode).toBe(0);
    expect(on.stdout).toContain(
      "✔ Added the Noto Devanagari and Tamil fallbacks to --font-heading and --font-sans in src/app/globals.css.",
    );
    expect(await block(dir)).toContain(
      `--k-font-sans: "Inter Variable", "Inter", ${notoStack}, system-ui, sans-serif;`,
    );
    expect((await readJson(path.join(dir, "kolam.json"))).themeSeed.indic).toBe("on");
  });

  it("says what indic=off did", async () => {
    const dir = await initialised();
    const run = await kolam(["theme", "set", "indic=off"], { cwd: dir });
    expect(run.stdout).toContain(
      "✔ Dropped the Noto Devanagari and Tamil fallbacks from --font-heading and --font-sans in src/app/globals.css.",
    );
  });

  it("refuses any value but on or off and writes nothing", async () => {
    const dir = await initialised();
    const before = await readFile(path.join(dir, css), "utf8");
    const run = await kolam(["theme", "set", "indic=maybe", "--json"], { cwd: dir });
    expect(run.exitCode).toBe(1);
    const { error } = JSON.parse(run.stdout);
    expect(error.code).toBe("E_VALIDATION");
    expect(error.message).toBe("indic must be on or off.");
    expect(await readFile(path.join(dir, css), "utf8")).toBe(before);
  });
});

describe("US-TOK-26 US-CLI-02 kolam init --font", () => {
  it("skips the Fonts prompt and installs and writes the fonts", async () => {
    const dir = await project("next-app");
    const run = await kolam(
      [
        "init",
        "--primitives",
        "base-ui",
        "--theme",
        "kolam",
        "--look",
        "flat",
        "--font",
        "fraunces/inter/jetbrains-mono",
        "--icons",
        "lucide",
        "--layout",
        "flat",
        "--no-ai",
      ],
      { cwd: dir },
    );
    expect(run.exitCode).toBe(0);
    for (const name of editorial) expect(run.installs.join("\n")).toContain(name);
    const config = await readJson(path.join(dir, "kolam.json"));
    expect(config.theme).toBe("local:custom");
    expect(config.themeSeed).toEqual({
      accent: "#E0502A",
      neutral: "stone",
      primary: "neutral",
      radius: "md",
      font: { heading: "Fraunces", sans: "Inter", mono: "JetBrains Mono" },
    });
    const text = await block(dir);
    expect(text).toContain("/* kolam:theme local:custom */");
    expect(text.split("\n").slice(1, 4)).toEqual(editorial.map((name) => `@import "${name}";`));
    // A later theme set rebuilds the same block, so it sees no hand edits.
    const again = await kolam(["theme", "set", "radius=lg", "--yes"], { cwd: dir });
    expect(again.exitCode).toBe(0);
  });

  it("keeps the Kolam pairing under --yes", async () => {
    const dir = await project("next-app");
    const run = await kolam(["init", "--yes", "--no-ai"], { cwd: dir });
    expect(run.exitCode).toBe(0);
    const config = await readJson(path.join(dir, "kolam.json"));
    expect(config.theme).toBe("kolam");
    expect(config.themeSeed).toBeUndefined();
    expect(await block(dir)).toContain('@import "@fontsource-variable/geist";');
  });

  it("asks for --font when it can't ask the Fonts question", async () => {
    const dir = await project("next-app");
    const run = await kolam(
      ["init", "--primitives", "radix", "--theme", "kolam", "--look", "flat", "--no-ai"],
      { cwd: dir },
    );
    expect(run.exitCode).toBe(1);
    expect(run.stdout).toContain(
      "This run can't ask questions. Pass --yes to take the defaults, or --font.",
    );
  });

  it("refuses a font with no package and writes nothing", async () => {
    const dir = await project("next-app");
    const run = await kolam(["init", "--yes", "--font", "papyrus/inter/-"], { cwd: dir });
    expect(run.exitCode).toBe(1);
    expect(run.stdout).toContain(
      "No Fontsource package for papyrus. Pick another font or self-host it by hand.",
    );
    await expect(stat(path.join(dir, "kolam.json"))).rejects.toThrow();
  });
});
