import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { kolamPieces, noChromium, starter } from "./authoring";
import { cleanup, kolam, registry } from "./support";

afterEach(cleanup);

describe("US-TOK-13 kolam check", () => {
  it("reports a raw border width, box-shadow or backdrop-filter with the file, the line and the token to use", async () => {
    const kolamRegistry = await registry(kolamPieces);
    const dir = await starter(kolamRegistry.url, { link: false });
    const file = path.join(dir, "registry/ui/data-card.tsx");
    const source = await readFile(file, "utf8");
    await writeFile(
      file,
      source.replace(
        'className="text-2xl tabular-nums"',
        'className="text-2xl tabular-nums border-2 shadow-[0_2px_0_#000] backdrop-blur-sm"',
      ),
    );
    const run = await kolam(["check"], {
      cwd: dir,
      env: { KOLAM_REGISTRY_URL: kolamRegistry.url, ...(await noChromium()) },
    });
    const line = source.split("\n").findIndex((l) => l.includes("text-2xl tabular-nums")) + 1;
    expect(run.exitCode).toBe(1);
    expect(run.stdout).toContain(
      `✖ data-card.tsx:${line} uses border-2. Use border-[length:var(--border-width-control,2px)] on a control or border-[length:var(--border-width-surface,2px)] on a surface.`,
    );
    expect(run.stdout).toContain(
      `✖ data-card.tsx:${line} uses shadow-[0_2px_0_#000]. Use shadow-[shadow:var(--data-card-shadow,0_2px_0_#000)] so a look can change it.`,
    );
    expect(run.stdout).toContain(
      `✖ data-card.tsx:${line} uses backdrop-blur-sm. Use backdrop-filter-[var(--overlay-filter,none)] on an overlay or backdrop-filter-[var(--card-filter,none)] on a card; a look sets the blur.`,
    );
    expect(run.stdout).toContain("3 to fix before you publish");
  });

  it("passes the same values read from tokens", async () => {
    const kolamRegistry = await registry(kolamPieces);
    const dir = await starter(kolamRegistry.url, { link: false });
    const file = path.join(dir, "registry/ui/data-card.tsx");
    const source = await readFile(file, "utf8");
    await writeFile(
      file,
      source.replace(
        'className="text-2xl tabular-nums"',
        'className="text-2xl tabular-nums border-[length:var(--border-width-surface,2px)] shadow-[shadow:var(--data-card-shadow,0_2px_0_#000)]"',
      ),
    );
    const run = await kolam(["check"], {
      cwd: dir,
      env: { KOLAM_REGISTRY_URL: kolamRegistry.url, ...(await noChromium()) },
    });
    expect(run.stdout).not.toContain("✖");
    expect(run.exitCode).toBe(0);
  });
});
