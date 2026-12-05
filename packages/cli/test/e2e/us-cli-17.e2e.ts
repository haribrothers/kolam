import { readFile, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import path from "node:path";
import { type Browser, chromium } from "playwright";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { kolamPieces, put, startDev, starter } from "./authoring";
import { cleanup, kolam, registry } from "./support";

let browser: Browser;
beforeAll(async () => {
  browser = await chromium.launch();
});
afterAll(async () => {
  await browser.close();
});
afterEach(cleanup);

/** A port nobody uses, found by asking the system for one. */
function freePort(): Promise<number> {
  return new Promise((resolve) => {
    const server = createServer();
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address() as { port: number };
      server.close(() => resolve(port));
    });
  });
}

async function devStarter() {
  const kolamRegistry = await registry(kolamPieces);
  const dir = await starter(kolamRegistry.url);
  const dev = await startDev(dir, ["--port", String(await freePort())]);
  const page = await browser.newPage();
  await page.goto(dev.url);
  await page.waitForSelector("html[data-kolam-ready]", { timeout: 90_000 });
  return { dir, dev, page };
}

const labels = (page: import("playwright").Page, item: string) =>
  page.locator(`[data-preview-card][data-item="${item}"] [data-preview-label]`).allTextContents();

describe("US-CLI-17", () => {
  it("shows each item in light and dark, in every size and every state of its preview", async () => {
    const kolamRegistry = await registry(kolamPieces);
    const dir = await starter(kolamRegistry.url);
    // A preview may list sizes: each state then renders once per size.
    await put(
      dir,
      "previews/data-card.preview.tsx",
      `import { DataCard } from "@/components/ui/data-card";

export default {
  sizes: ["sm", "lg"],
  states: {
    default: ({ size }: { size?: string }) => <DataCard label={\`Members \${size}\`} value={1284} trend={12} />,
    loading: () => <DataCard label="Members" value={1284} loading />,
  },
};
`,
    );
    const dev = await startDev(dir, ["--port", String(await freePort())]);
    try {
      expect(dev.output()).toMatch(/✔ Preview at http:\/\/localhost:\d+/);
      const page = await browser.newPage();
      await page.goto(dev.url);
      await page.waitForSelector("html[data-kolam-ready]", { timeout: 90_000 });
      expect(await labels(page, "data-card")).toEqual([
        "Light · default",
        "Light · loading",
        "Dark · default",
        "Dark · loading",
      ]);
      const darkBody = page.locator('[data-preview-card][data-mode="dark"] [data-preview-body]');
      expect(await darkBody.first().getAttribute("data-mode")).toBe("dark");
      const sizes = page.locator(
        '[data-preview-card][data-state="default"][data-mode="light"] [data-preview-size]',
      );
      expect(await sizes.count()).toBe(2);
      expect(await sizes.nth(1).textContent()).toContain("Members lg");
    } finally {
      await dev.stop();
    }
  });

  it("lists the free built-in themes and the registry's theme items in the theme picker", async () => {
    const { dev, page } = await devStarter();
    try {
      const options = await page.getByLabel("Theme").locator("option").allTextContents();
      expect(options).toEqual([
        "Kolam",
        "Neutral",
        "Turmeric",
        "Peacock",
        "Neel",
        "High contrast",
        "Acme theme",
      ]);
    } finally {
      await dev.stop();
    }
  });

  it("re-renders every preview with a theme's tokens when it is picked", async () => {
    const { dev, page } = await devStarter();
    try {
      const body = page
        .locator('[data-preview-card][data-mode="light"] [data-preview-body]')
        .first();
      const accent = () =>
        body.evaluate((el) =>
          getComputedStyle(el).getPropertyValue("--accent").trim().toLowerCase(),
        );
      expect(await accent()).not.toBe("#0f766e");
      await page.getByLabel("Theme").selectOption({ label: "Acme theme" });
      expect(await body.getAttribute("data-theme")).toBe("acme-theme");
      expect(await accent()).toBe("#0f766e");
      expect(await labels(page, "data-card")).toContain("Light · Acme theme");
    } finally {
      await dev.stop();
    }
  });

  it('labels a state named "loading" as "Light · loading"', async () => {
    const { dev, page } = await devStarter();
    try {
      const card = page.locator(
        '[data-preview-card][data-item="data-card"][data-state="loading"][data-mode="light"]',
      );
      expect(await card.locator("[data-preview-label]").textContent()).toBe("Light · loading");
      expect(await card.locator("[data-preview-body]").textContent()).toContain("Loading");
    } finally {
      await dev.stop();
    }
  });

  it("reloads the affected previews within 1 second of saving a source file", async () => {
    const { dir, dev, page } = await devStarter();
    try {
      const file = path.join(dir, "registry/ui/data-card.tsx");
      const source = await readFile(file, "utf8");
      const saved = Date.now();
      await writeFile(
        file,
        source.replace("<CardDescription>{label}", "<CardDescription>Saved {label}"),
      );
      await page
        .locator('[data-preview-card][data-item="data-card"]')
        .first()
        .getByText("Saved Active members")
        .waitFor({ timeout: 1000 });
      expect(Date.now() - saved).toBeLessThan(1000);
    } finally {
      await dev.stop();
    }
  });

  it("uses the next free port when the one asked for is busy, and says so", async () => {
    const kolamRegistry = await registry(kolamPieces);
    const dir = await starter(kolamRegistry.url);
    const port = await freePort();
    const busy = createServer();
    await new Promise<void>((resolve) => busy.listen(port, "127.0.0.1", resolve));
    const dev = await startDev(dir, ["--port", String(port)]);
    try {
      // The next free port: usually port + 1, unless another run took it first.
      const used = Number(/so the preview uses (\d+)\./.exec(dev.output())?.[1]);
      expect(dev.output()).toContain(`! Port ${port} is busy, so the preview uses ${used}.`);
      expect(used).toBeGreaterThan(port);
      expect(used).toBeLessThan(port + 100);
      expect(dev.url).toBe(`http://localhost:${used}`);
    } finally {
      await dev.stop();
      await new Promise<void>((resolve) => busy.close(() => resolve()));
    }
  });

  it("writes a docs page per item in the Kolam docs layout, with props read from its types", async () => {
    const kolamRegistry = await registry(kolamPieces);
    const dir = await starter(kolamRegistry.url);
    const run = await kolam(["docs"], { cwd: dir });
    expect(run.exitCode).toBe(0);
    expect(run.stdout).toContain("✔ data-card → docs/data-card.mdx · 4 props");
    expect(run.stdout).toContain("✔ acme-theme → docs/acme-theme.mdx · 6 tokens");
    const page = await readFile(path.join(dir, "docs/data-card.mdx"), "utf8");
    for (const heading of [
      "# Data card",
      "## Installation",
      "## Examples",
      "## Props",
      "## Accessibility",
    ]) {
      expect(page).toContain(heading);
    }
    expect(page).toContain("npx kolamui add @acme/data-card");
    expect(page).toContain("States shown in kolam dev: default, loading, falling.");
    expect(page).toContain("| Prop | Type | Default | Description |");
    expect(page).toContain(
      '| `label` | `string` | required | What the number counts, such as "Active members". |',
    );
    expect(page).toContain(
      "| `loading` | `boolean` | `false` | Shows a placeholder while the number loads. |",
    );
    expect(page).toContain(
      "| `trend` | `number` | — | Change since the last period, in percent. |",
    );
    // Hand-written sections stay as they were.
    expect(page).toContain(
      "- Reduced motion: the number appears straight away instead of counting up.",
    );
    const manifest = JSON.parse(await readFile(path.join(dir, "kolam-registry.json"), "utf8"));
    expect(manifest.items.find((i: { name: string }) => i.name === "acme-theme").docs).toBe(
      "docs/acme-theme.mdx",
    );
  });
});
