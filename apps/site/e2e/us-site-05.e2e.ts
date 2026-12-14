import { expect, type Page, test } from "@playwright/test";
import {
  holdAt,
  hydrated,
  loopOf,
  runningLoops,
  setTabHidden,
  styleOf,
} from "./support/home-motion";

const section = (page: Page) => page.locator("section[aria-labelledby=why-title]");
const cell = (page: Page, id: string) => section(page).locator(`[data-cell=${id}]`);
const stage = (page: Page) => cell(page, "looks").locator("[data-slot=looks-stage]");
const lookSwitch = (page: Page) => cell(page, "looks").getByRole("radiogroup", { name: "Look" });
const lines = (page: Page) => cell(page, "update").locator("[data-slot=update-terminal] li");
const steps = (page: Page) => cell(page, "agent").locator("[data-step]");
const controls = (page: Page) => cell(page, "a11y").locator("[data-slot=a11y-controls]");
const primitive = (page: Page) => cell(page, "a11y").getByRole("radiogroup", { name: "Primitive" });

const transcript = [
  "$npx kolamui update dialog",
  "dialog 1.3.0 → 1.4.0",
  "✔merged 3 upstream changes",
  "✔kept your 2 edits",
  "Backup saved · kolam restore",
];

test.describe("US-SITE-05 Why Kolam bento of proofs", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("shows the eyebrow, the heading and the four tiles in order, the looks tile two rows tall", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(section(page)).toContainText("Why Kolam");
    await expect(section(page).getByRole("heading", { level: 2 })).toHaveText(
      "Yours to change, safe to update.",
    );
    const cells = section(page).locator("[data-slot=why-cell]");
    await expect(cells).toHaveText([
      /^One API, five looks\. Flat, glass, brutal, material or enterprise: switch the look and every component follows, with no new props\./,
      /^Update without losing your edits\. Your copy stays yours; updates merge around it\./,
      /^Ready for your coding agent\. An MCP server, llms\.txt and a skill, so agents install Kolam the way the docs say\./,
      /^Accessible by default\. The same keyboard, focus and contrast on Base UI or Radix, in every theme\./,
    ]);
    const looks = await cell(page, "looks").boundingBox();
    const update = await cell(page, "update").boundingBox();
    const agent = await cell(page, "agent").boundingBox();
    const strip = await cell(page, "a11y").boundingBox();
    expect(looks?.height ?? 0).toBeCloseTo((update?.height ?? 0) + (agent?.height ?? 0) + 1, 0);
    expect(strip?.width ?? 0).toBeGreaterThan((looks?.width ?? 0) + (update?.width ?? 0));
  });

  test("cycles the same fragment through Flat, Glass and Brutal with the real looks, until one is picked", async ({
    page,
  }) => {
    await page.goto("/");
    await hydrated(page);
    await cell(page, "looks").scrollIntoViewIfNeeded();
    await expect(stage(page)).toHaveAttribute("data-look", "flat");
    const markup = await stage(page).innerHTML();
    await expect(stage(page)).toHaveAttribute("data-look", "glass", { timeout: 6_000 });
    await expect(stage(page)).toHaveAttribute("data-look", "brutal", { timeout: 6_000 });
    // The same markup in every look: only the look attribute changes.
    expect((await stage(page).innerHTML()).length).toBe(markup.length);
    await lookSwitch(page).getByRole("radio", { name: "Glass" }).click();
    await expect(stage(page)).toHaveAttribute("data-look", "glass");
    await expect(stage(page)).not.toHaveAttribute("data-cycling", "");
    await page.waitForTimeout(3_500);
    await expect(stage(page)).toHaveAttribute("data-look", "glass");
  });

  test("shows the update command and wipes its output in line by line, on a 10 second loop", async ({
    page,
  }) => {
    await page.goto("/");
    await cell(page, "update").scrollIntoViewIfNeeded();
    await expect(lines(page)).toHaveText(transcript);
    for (const index of [0, 4]) {
      expect(await loopOf(lines(page).nth(index))).toMatchObject({
        name: `home-line-${index}`,
        duration: 10_000,
        iterations: Number.POSITIVE_INFINITY,
      });
    }
    const terminal = cell(page, "update").locator("[data-slot=update-terminal]");
    await holdAt(terminal, 0);
    expect(await styleOf(lines(page).first(), "clip-path")).toBe("inset(0px 100% 0px 0px)");
    await holdAt(terminal, 1_200);
    expect(await styleOf(lines(page).first(), "clip-path")).toMatch(/^inset\(0px( 0px){0,3}\)$/);
    expect(await styleOf(lines(page).last(), "clip-path")).toBe("inset(0px 100% 0px 0px)");
    await holdAt(terminal, 5_000);
    for (const index of [0, 4]) {
      expect(await styleOf(lines(page).nth(index), "clip-path")).toMatch(
        /^inset\(0px( 0px){0,3}\)$/,
      );
    }
  });

  test("follows the request with kolam_search, kolam_get_item and kolam_add, one after another", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(cell(page, "agent")).toContainText("Add a pricing section with a billing switch");
    await expect(steps(page)).toHaveCount(3);
    await expect(steps(page).nth(0)).toContainText("kolam_search");
    await expect(steps(page).nth(1)).toContainText("kolam_get_item");
    await expect(steps(page).nth(2)).toContainText("kolam_add");
    const loops = await Promise.all([0, 1, 2].map((index) => loopOf(steps(page).nth(index))));
    expect(loops.map((loop) => loop?.name)).toEqual(["home-step-1", "home-step-2", "home-step-3"]);
    for (const loop of loops) expect(loop?.duration).toBe(10_000);
    const demo = cell(page, "agent").locator("[data-slot=agent-demo]");
    await holdAt(demo, 2_000);
    expect(Number(await styleOf(steps(page).nth(0), "opacity"))).toBe(1);
    expect(Number(await styleOf(steps(page).nth(2), "opacity"))).toBe(0);
    await holdAt(demo, 6_000);
    expect(Number(await styleOf(steps(page).nth(2), "opacity"))).toBe(1);
  });

  test("moves a focus ring across the controls and alternates Base UI and Radix until one is chosen", async ({
    page,
  }) => {
    await page.goto("/");
    await hydrated(page);
    await cell(page, "a11y").scrollIntoViewIfNeeded();
    await expect(controls(page)).toContainText("Save changes");
    await expect(controls(page)).toContainText("Notify me");
    await expect(controls(page)).toContainText("Remember me");
    await expect(controls(page)).toContainText("Monthly");
    const ring = controls(page).locator("[data-slot=focus-travel]");
    const first = await ring.boundingBox();
    await expect
      .poll(async () => (await ring.boundingBox())?.x, { timeout: 4_000 })
      .not.toBe(first?.x);
    await expect(controls(page)).toHaveAttribute("data-primitives", "base-ui");
    await expect(controls(page)).toHaveAttribute("data-primitives", "radix", { timeout: 6_000 });
    // The same look on either primitive: the button keeps its size.
    const button = controls(page).getByText("Save changes");
    const radixBox = await button.boundingBox();
    await primitive(page).getByRole("radio", { name: "Base UI" }).click();
    await expect(controls(page)).toHaveAttribute("data-primitives", "base-ui");
    expect(await button.boundingBox()).toEqual(radixBox);
    await page.waitForTimeout(4_500);
    await expect(controls(page)).toHaveAttribute("data-primitives", "base-ui");
  });

  test("pauses the loops while the section is off screen or the tab is hidden", async ({
    page,
  }) => {
    await page.goto("/");
    await hydrated(page);
    await expect(section(page)).toHaveAttribute("data-home-motion", "paused");
    expect(await styleOf(lines(page).first(), "animation-play-state")).toBe("paused");
    await cell(page, "update").scrollIntoViewIfNeeded();
    await expect(section(page)).toHaveAttribute("data-home-motion", "running");
    await setTabHidden(page, true);
    await expect(section(page)).toHaveAttribute("data-home-motion", "paused");
    await setTabHidden(page, false);
    await expect(section(page)).toHaveAttribute("data-home-motion", "running");
  });

  test("shows the full output, Flat and nothing moving with reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await hydrated(page);
    await section(page).scrollIntoViewIfNeeded();
    expect(await runningLoops(section(page))).toBe(0);
    await expect(lines(page)).toHaveText(transcript);
    for (const index of [0, 4]) {
      expect(await styleOf(lines(page).nth(index), "clip-path")).toBe("none");
    }
    for (const index of [0, 1, 2]) {
      expect(await styleOf(steps(page).nth(index), "opacity")).toBe("1");
    }
    await page.waitForTimeout(3_500);
    await expect(stage(page)).toHaveAttribute("data-look", "flat");
    await expect(controls(page)).toHaveAttribute("data-primitives", "base-ui");
  });

  test("links to the migration guide below the tiles, the only place another kit is named", async ({
    page,
  }) => {
    await page.goto("/");
    const link = section(page).getByRole("link", {
      name: "Coming from shadcn/ui? Migrate in one command →",
    });
    await expect(link).toHaveAttribute("href", "/docs/migrate-from-shadcn");
    const text = (await page.locator("main").textContent()) ?? "";
    expect(text.match(/shadcn/g)).toHaveLength(1);
  });

  test("stacks the tiles in one column on a phone, the controls in a grid", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    const xs = await section(page)
      .locator("[data-slot=why-cell]")
      .evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().x)));
    expect(new Set(xs).size).toBe(1);
    expect(await styleOf(controls(page), "display")).toBe("grid");
  });
});
