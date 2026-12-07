import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { kolamPieces, linkPackages, noChromium, put, registryProject, starter } from "./authoring";
import { cleanup, kolam, registry } from "./support";

afterEach(cleanup);

/** The starter with one raw colour on line 14 of data-card.tsx. */
async function starterWithRawColour(kolamUrl: string) {
  const dir = await starter(kolamUrl);
  const file = path.join(dir, "registry/ui/data-card.tsx");
  const lines = (await readFile(file, "utf8")).split("\n");
  expect(lines[13]?.trim()).toBe("<Card>");
  lines[13] = (lines[13] as string).replace("<Card>", '<Card style={{ borderColor: "#1F7A4D" }}>');
  await writeFile(file, lines.join("\n"));
  return dir;
}

describe("US-CLI-18", () => {
  it("prints every check on the starter with one raw colour, and how many to fix", async () => {
    const kolamRegistry = await registry(kolamPieces);
    const dir = await starterWithRawColour(kolamRegistry.url);
    const run = await kolam(["check"], {
      cwd: dir,
      env: { KOLAM_REGISTRY_URL: kolamRegistry.url },
    });
    expect(run.stdout.trim().split("\n")).toEqual([
      "✔ Labels and roles on 3 items",
      "✔ Contrast 4.5:1 in light and dark",
      "✔ Works with Base UI and Radix",
      "✔ Respects reduced motion",
      "✖ data-card.tsx:14 uses #1F7A4D. Use the success token.",
      "✔ No secrets in files",
      "1 to fix before you publish",
    ]);
    expect(run.exitCode).toBe(1);
  });

  it("exits 1 on any ✖ line, 0 with only ✔ and ! lines, and 1 on ! lines with --strict", async () => {
    const kolamRegistry = await registry(kolamPieces);
    const env = { KOLAM_REGISTRY_URL: kolamRegistry.url, ...(await noChromium()) };
    const dir = await starter(kolamRegistry.url, { link: false });
    const clean = await kolam(["check"], { cwd: dir, env });
    expect(clean.stdout).toContain("! Render checks skipped.");
    expect(clean.stdout).not.toContain("✖");
    expect(clean.exitCode).toBe(0);
    const strict = await kolam(["check", "--strict"], { cwd: dir, env });
    expect(strict.exitCode).toBe(1);
  });

  it("names the token to use for raw colours, sizes and durations", async () => {
    const kolamRegistry = await registry(kolamPieces);
    const dir = await starter(kolamRegistry.url, { link: false });
    const file = path.join(dir, "registry/ui/data-card.tsx");
    const source = await readFile(file, "utf8");
    await writeFile(
      file,
      source.replace(
        'className="text-2xl tabular-nums"',
        'className="text-2xl tabular-nums text-[#1F7A4D] h-[38px] duration-[180ms]"',
      ),
    );
    const run = await kolam(["check"], {
      cwd: dir,
      env: { KOLAM_REGISTRY_URL: kolamRegistry.url, ...(await noChromium()) },
    });
    expect(run.exitCode).toBe(1);
    const line = (
      source.split("\n").findIndex((l) => l.includes("text-2xl tabular-nums")) + 1
    ).toString();
    expect(run.stdout).toContain(`✖ data-card.tsx:${line} uses #1F7A4D. Use text-success.`);
    expect(run.stdout).toContain(`✖ data-card.tsx:${line} uses h-[38px]. Use h-control-md.`);
    expect(run.stdout).toContain(
      `✖ data-card.tsx:${line} uses duration-[180ms]. Use duration-fast.`,
    );
    expect(run.stdout).toContain("3 to fix before you publish");
  });

  it("renders an item on both primitives and fails when focus, keys or names differ", async () => {
    const kolamRegistry = await registry(kolamPieces);
    const dir = await registryProject(
      {
        name: "acme",
        items: [
          {
            name: "toggle-card",
            kind: "component",
            version: "0.1.0",
            title: "Toggle card",
            primitives: ["base-ui", "radix"],
            files: ["registry/ui/toggle-card.tsx"],
            variants: { radix: { files: ["registry/radix/toggle-card.tsx"] } },
          },
        ],
      },
      {
        "styles/globals.css": '@import "tailwindcss";\n',
        "tsconfig.json": JSON.stringify({
          compilerOptions: {
            jsx: "react-jsx",
            paths: { "@/components/ui/*": ["./registry/ui/*"], "@/*": ["./*"] },
          },
        }),
        "registry/ui/toggle-card.tsx":
          'export function ToggleCard() {\n  return <button type="button">Show details</button>;\n}\n',
        "registry/radix/toggle-card.tsx":
          'export function ToggleCard() {\n  return <span role="button">More</span>;\n}\n',
        "previews/toggle-card.preview.tsx":
          'import { ToggleCard } from "@/components/ui/toggle-card";\n\nexport default { states: { default: () => <ToggleCard /> } };\n',
      },
    );
    await linkPackages(dir);
    const run = await kolam(["check"], {
      cwd: dir,
      env: { KOLAM_REGISTRY_URL: kolamRegistry.url },
    });
    expect(run.exitCode).toBe(1);
    expect(run.stdout).toContain(
      "✖ toggle-card · default: focus order, keyboard handling, accessible names differ between Base UI and Radix.",
    );
    expect(run.stdout).not.toContain("✔ Works with Base UI and Radix");
  });

  it("fails previews with unnamed controls, low contrast or motion that ignores reduced motion", async () => {
    const kolamRegistry = await registry(kolamPieces);
    const dir = await registryProject(
      {
        name: "acme",
        items: [
          {
            name: "rough-card",
            kind: "component",
            version: "0.1.0",
            title: "Rough card",
            files: ["registry/ui/rough-card.tsx"],
          },
        ],
      },
      {
        "styles/globals.css": '@import "tailwindcss";\n',
        "tsconfig.json": JSON.stringify({
          compilerOptions: {
            jsx: "react-jsx",
            paths: { "@/components/ui/*": ["./registry/ui/*"] },
          },
        }),
        "registry/ui/rough-card.tsx": [
          "export function RoughCard() {",
          "  return (",
          '    <div style={{ background: "white" }}>',
          '      <button type="button" />',
          '      <p style={{ color: "silver" }}>Faint words</p>',
          '      <span style={{ display: "inline-block", animation: "wobble 1s infinite" }}>Wobble</span>',
          "    </div>",
          "  );",
          "}",
          "",
        ].join("\n"),
        "previews/rough-card.preview.tsx":
          'import { RoughCard } from "@/components/ui/rough-card";\n\nexport default { states: { default: () => <RoughCard /> } };\n',
      },
    );
    await linkPackages(dir);
    const run = await kolam(["check"], {
      cwd: dir,
      env: { KOLAM_REGISTRY_URL: kolamRegistry.url },
    });
    expect(run.exitCode).toBe(1);
    expect(run.stdout).toMatch(
      /✖ rough-card · Light · default: Buttons must have discernible text \(button-name/,
    );
    expect(run.stdout).toMatch(/✖ rough-card · Light · default: contrast [\d.]+:1 is below 4\.5:1/);
    expect(run.stdout).toContain(
      "✖ rough-card · Light · default still moves with reduced motion on (wobble 1s).",
    );
  });

  it("fails on secret files and tokens, naming the file", async () => {
    const kolamRegistry = await registry(kolamPieces);
    const dir = await starter(kolamRegistry.url, { link: false });
    await put(dir, "registry/ui/.env", "ACME_TOKEN=1\n");
    await put(
      dir,
      "registry/hooks/use-count-up.ts",
      `export const token = "kol_cli_${"a".repeat(24)}";\n`,
    );
    const run = await kolam(["check"], {
      cwd: dir,
      env: { KOLAM_REGISTRY_URL: kolamRegistry.url, ...(await noChromium()) },
    });
    expect(run.exitCode).toBe(1);
    expect(run.stdout).toContain("✖ registry/ui/.env looks like a secret file.");
    expect(run.stdout).toContain(
      "✖ registry/hooks/use-count-up.ts contains what looks like a secret.",
    );
    expect(run.stdout).not.toContain("✔ No secrets in files");
  });

  it("runs the static checks and skips the render checks with a ! line when Chromium is missing", async () => {
    const kolamRegistry = await registry(kolamPieces);
    const dir = await starterWithRawColour(kolamRegistry.url);
    const run = await kolam(["check"], {
      cwd: dir,
      env: { KOLAM_REGISTRY_URL: kolamRegistry.url, ...(await noChromium()) },
    });
    expect(run.stdout.trim().split("\n")).toEqual([
      "! Render checks skipped. Run npx playwright install chromium to run them.",
      "✖ data-card.tsx:14 uses #1F7A4D. Use the success token.",
      "✔ No secrets in files",
      "1 to fix before you publish",
    ]);
    expect(run.exitCode).toBe(1);
  });
});
