import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { generateThemeBlock, tokens } from "@kolamui/tokens";
import { afterEach, describe, expect, it } from "vitest";
import packageJson from "../../package.json" with { type: "json" };
import { button, v130, v140 } from "./merge-fixtures";
import { cleanup, kolam, project, readJson, readText, registry, type TestItem } from "./support";

afterEach(cleanup);

const css = "src/app/globals.css";
const today = generateThemeBlock(tokens, { theme: "kolam", style: "flat" });
/** The theme block as kolam 0.1.0 wrote it: 0.2.0 brought these 17 settings. */
const since01 =
  /^\s*--(?:k-duration-ambient|duration-ambient|transition-duration-ambient|indicator-(?:stretch|lead|squash)|nav-indicator-size|highlight-glide-duration|radio-pop-scale|slider-(?:overdrag|wake-opacity)|toast-timer-size|scrub-step-distance|tooltip-warm-window|branch-trace-duration|meter-wave|avatar-spread):.*\n/gm;
const block01 = today.replace(since01, "");

/** A project that kolam 0.1.0 set up, with button 1.3.0 and whatever else the registry has. */
async function from01(block = block01, others: TestItem[] = []) {
  const server = await registry([button("1.3.0", v130), ...others]);
  const dir = await project("next-app");
  await writeFile(
    path.join(dir, "kolam.json"),
    JSON.stringify({ kolam: "0.1.0", theme: "kolam", style: "flat", tailwind: { css } }),
  );
  await writeFile(path.join(dir, css), `@import "tailwindcss";\n${block}\nbody { margin: 0; }\n`);
  const env = { KOLAM_REGISTRY_URL: server.url };
  const run = (...args: string[]) => kolam(args, { cwd: dir, env });
  const added = await run("add", "button", ...others.map((item) => item.name));
  if (added.exitCode !== 0) throw new Error(added.stdout + added.stderr);
  return { server, dir, run, styles: () => readText(path.join(dir, css)) };
}

describe("kolam update in a project from kolam 0.1", () => {
  it("adds the new theme settings with the items, and one restore undoes both", async () => {
    expect(block01.split("\n")).toHaveLength(today.split("\n").length - 17);
    const p = await from01();
    const before = await p.styles();
    await p.server.publish([button("1.4.0", v140())]);
    const run = await p.run("update", "--yes");
    expect(run.exitCode).toBe(0);
    expect(run.stdout).toContain("✔ Updated button.tsx to 1.4.0.");
    expect(run.stdout).toContain(`✔ Added 17 new theme settings to ${css}`);
    expect(await p.styles()).toBe(`@import "tailwindcss";\n${today}\nbody { margin: 0; }\n`);
    expect((await readJson(path.join(p.dir, "kolam.json"))).kolam).toBe(packageJson.version);

    const again = await p.run("update", "--yes");
    expect(again.stdout).toContain("All installed items are up to date.");
    expect(again.stdout).not.toContain("theme setting");

    await p.run("restore");
    expect(await p.styles()).toBe(before);
    expect((await readJson(path.join(p.dir, "kolam.json"))).kolam).toBe("0.1.0");
    expect((await readJson(path.join(p.dir, "kolam.lock"))).items.button.version).toBe("1.3.0");
  });

  it("adds them when no item is newer, names them as JSON, and keeps an edited colour", async () => {
    const p = await from01(
      block01.replace("--k-vermilion-500: #e0502a;", "--k-vermilion-500: red;"),
    );
    const run = await p.run("update", "--json");
    const { theme } = JSON.parse(run.stdout).result;
    expect(theme.added).toHaveLength(17);
    expect(theme.added).toContain("--duration-ambient");
    const styles = await p.styles();
    expect(styles).toContain("--k-vermilion-500: red;");
    expect(styles).toContain("--duration-ambient: var(--k-duration-ambient);");
  });

  it("has doctor name the missing settings until update adds them", async () => {
    const p = await from01();
    const warning = `The theme block in ${css} lacks 17 newer theme settings. Add them with npx kolamui update; your edits stay.`;
    expect((await p.run("doctor")).stdout).toContain(warning);
    await p.run("update", "--yes");
    expect((await p.run("doctor")).stdout).not.toContain("newer theme setting");
  });

  it("changes the theme without asking when nobody edited the block", async () => {
    const p = await from01();
    const run = await p.run("theme", "add", "turmeric", "--yes");
    expect(run.exitCode).toBe(0);
    expect(await p.styles()).toContain("/* kolam:theme turmeric */");

    const edited = await from01(
      block01.replace("--k-vermilion-500: #e0502a;", "--k-vermilion-500: red;"),
    );
    const refused = await edited.run("theme", "add", "turmeric", "--yes");
    expect(refused.exitCode).toBe(1);
    expect(refused.stderr + refused.stdout).toContain("The kolam theme block has local changes.");
  });

  it("says so when a new version has the same files", async () => {
    const card = (version: string): TestItem => ({
      name: "card",
      version,
      files: { "registry/ui/card.tsx": "export const card = 1;\n" },
    });
    const p = await from01(block01, [card("1.0.0")]);
    await p.server.publish([card("1.1.0")]);
    const run = await p.run("update", "card", "--yes");
    expect(run.stdout).toContain("✔ 1 item has a new version with the same files: card 1.1.0");
    // The other items weren't updated, so kolam.json keeps its version.
    expect((await readJson(path.join(p.dir, "kolam.json"))).kolam).toBe("0.1.0");
  });
});

describe("kolam list", () => {
  it("offers only versions newer than the installed one", async () => {
    const p = await from01();
    const lockFile = path.join(p.dir, "kolam.lock");
    const lock = JSON.parse(await readFile(lockFile, "utf8"));
    lock.items.button.version = "1.5.0";
    await writeFile(lockFile, JSON.stringify(lock));
    expect((await p.run("list")).stdout).not.toContain("available");
    await p.server.publish([button("1.6.0", v140())]);
    expect((await p.run("list")).stdout).toContain("→ 1.6.0 available");
  });
});

describe("kolam add with a typo", () => {
  it("suggests the nearest name", async () => {
    const p = await from01();
    const near = await p.run("add", "buton");
    expect(near.exitCode).toBe(1);
    expect(near.stderr + near.stdout).toContain("Did you mean button?");
    const far = await p.run("add", "spreadsheet");
    expect(far.stderr + far.stdout).toContain("We couldn't find spreadsheet");
    expect(far.stderr + far.stdout).not.toContain("Did you mean");
  });
});
