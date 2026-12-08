import { expect, type Page, test } from "@playwright/test";
import { holdAt, hydrated, loopOf, runningLoops, styleOf } from "./support/home-motion";

const section = (page: Page) => page.locator("section[aria-labelledby=why-title]");
const card = (page: Page, id: string) => section(page).locator(`[data-card=${id}]`);
const command = (page: Page) => card(page, "update").locator("[data-slot=terminal-command]");
const output = (page: Page) => card(page, "update").locator("[data-slot=terminal-output]");
const demo = (page: Page) => card(page, "a11y").locator("[data-slot=primitives-demo]");
const frame = (page: Page) => card(page, "a11y").locator("iframe:visible");

const transcript = [
  "dialog 1.3.0 → 1.4.0",
  "✔merged 3 upstream changes",
  "✔kept your 2 edits",
  "Backup saved · undo with kolam restore",
];

test.describe("US-SITE-05 Why Kolam with four live cards", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("shows the heading, the lead and the cards in order", async ({ page }) => {
    await page.goto("/system/home-preview");
    await expect(section(page).getByRole("heading", { level: 2 })).toHaveText("Why Kolam");
    await expect(section(page)).toContainText(
      "Copy-in components you can still update, theme and ship as whole apps.",
    );
    await expect(section(page).getByRole("heading", { level: 3 })).toHaveText([
      "Update without losing your edits",
      "One theme everywhere",
      "Apps, not just components",
      "Accessible by default",
    ]);
    // Two columns of equal cards, each demo the same height.
    const boxes = await section(page)
      .locator("[data-slot=why-demo]")
      .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height));
    expect(boxes).toEqual([220, 220, 220, 220]);
  });

  test("shows the update command and types its output in, on a 10 second loop", async ({
    page,
  }) => {
    await page.goto("/");
    await card(page, "update").scrollIntoViewIfNeeded();
    await expect(command(page)).toHaveText("npx kolamui update dialog");
    await expect(output(page).locator("li")).toHaveText(transcript);
    // The loop starts 4 s in, so the output is there when the card first shows.
    expect(await loopOf(output(page))).toMatchObject({
      name: "home-type",
      duration: 10_000,
      delay: -4_000,
      iterations: Number.POSITIVE_INFINITY,
    });
    expect(await styleOf(output(page), "animation-timing-function")).toBe("steps(32)");

    // The start of a loop: the output is hidden behind its left edge.
    await holdAt(output(page), 0);
    expect(await styleOf(output(page), "clip-path")).toBe("inset(0px 100% 0px 0px)");
    // Part-way through the typing: some of it shows.
    await holdAt(output(page), 1_900);
    const typing = /inset\(0px ([\d.]+)% 0px 0px\)/.exec(await styleOf(output(page), "clip-path"));
    expect(Number(typing?.[1])).toBeGreaterThan(0);
    expect(Number(typing?.[1])).toBeLessThan(100);
    // From 3 s to the end of the loop: all of it.
    for (const at of [3_000, 9_900]) {
      await holdAt(output(page), at);
      expect(await styleOf(output(page), "clip-path")).toMatch(/^inset\(0px( 0px){0,3}\)$/);
    }
    await expect(card(page, "update")).toContainText(
      "Your copy stays yours. kolam diff shows what changed upstream, and updates merge around your edits.",
    );
  });

  test("pauses the terminal loop while the card is off screen", async ({ page }) => {
    await page.goto("/");
    await hydrated(page);
    await expect(section(page)).toHaveAttribute("data-home-motion", "paused");
    expect(await styleOf(output(page), "animation-play-state")).toBe("paused");
    await card(page, "update").scrollIntoViewIfNeeded();
    await expect(section(page)).toHaveAttribute("data-home-motion", "running");
    expect(await styleOf(output(page), "animation-play-state")).toBe("running");
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(section(page)).toHaveAttribute("data-home-motion", "paused");
    expect(await styleOf(output(page), "animation-play-state")).toBe("paused");
  });

  test("shows one theme's values beside three labelled previews", async ({ page }) => {
    await page.goto("/");
    const theme = card(page, "theme");
    await expect(theme.locator("dt")).toHaveText(["--primary", "--accent", "--radius-md"]);
    await expect(theme.locator("dd")).toHaveText(["#18181B", "#E0502A", "8px"]);
    await expect(theme.getByRole("list", { name: "Previews" }).getByRole("listitem")).toHaveText(
      ["Your app", "Docs preview", "Figma Variables"].map((label) => new RegExp(`${label}$`)),
    );
    await expect(theme).toContainText(
      "Make a theme in Studio once; code, docs and Figma read the same tokens.",
    );
  });

  test("shows the calendar, kanban and AI chat kits with their install command", async ({
    page,
  }) => {
    await page.goto("/system/home-preview");
    const kits = card(page, "kits");
    expect(
      await kits
        .locator("[data-kit]")
        .evaluateAll((els) => els.map((el) => el.getAttribute("data-kit"))),
    ).toEqual(["Calendar", "Kanban", "AI chat"]);
    await expect(kits.locator("[data-slot=kit-command]")).toHaveText("npx kolamui add calendar-01");
    await expect(kits).toContainText(
      "Whole working screens, free and MIT, installed as source you can change.",
    );
  });

  test("shows the agent card in the kits card's place while no kit has shipped", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(card(page, "kits")).toHaveCount(0);
    await expect(section(page).getByRole("heading", { level: 3 })).toHaveText([
      "Update without losing your edits",
      "One theme everywhere",
      "Ready for your coding agent",
      "Accessible by default",
    ]);
  });

  test("reveals the agent's tool calls one after another, and shows them all with reduced motion", async ({
    page,
  }) => {
    await page.goto("/");
    const steps = card(page, "agents").locator(".home-step");
    await expect(steps).toHaveCount(3);
    const names = await steps.evaluateAll((els) =>
      els.map((el) => getComputedStyle(el).animationName),
    );
    expect(names).toEqual(["home-step-1", "home-step-2", "home-step-3"]);

    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.reload();
    const still = card(page, "agents").locator(".home-step");
    for (const step of await still.all()) {
      await expect(step).toBeVisible();
      expect(await step.evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
      expect(await step.evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
    }
  });

  test("re-renders the Delete project? sample on the chosen primitive with the same look", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const a11y = card(page, "a11y");
    await a11y.scrollIntoViewIfNeeded();
    const dialog = (primitives: string) =>
      a11y
        .frameLocator(`iframe[data-primitives=${primitives}]`)
        .locator("[data-slot=alert-dialog-content]");
    await expect(frame(page)).toHaveAttribute("data-primitives", "base-ui");
    await expect(dialog("base-ui")).toContainText("Delete project?");
    await expect(
      a11y.frameLocator("iframe[data-primitives=base-ui]").locator("main"),
    ).toHaveAttribute("data-primitives", "base-ui");
    const baseBox = await dialog("base-ui").boundingBox();
    // The whole dialog shows inside its frame.
    const fits = await dialog("base-ui").evaluate((el) => {
      const rect = el.getBoundingClientRect();
      return (
        rect.top >= 0 && rect.left >= 0 && rect.bottom <= innerHeight && rect.right <= innerWidth
      );
    });
    expect(fits).toBe(true);

    await a11y.getByRole("radio", { name: "Radix" }).click();
    await expect(frame(page)).toHaveAttribute("data-primitives", "radix");
    await expect(
      a11y.frameLocator("iframe[data-primitives=radix]").locator("main"),
    ).toHaveAttribute("data-primitives", "radix");
    await expect(dialog("radix")).toContainText("Delete project?");
    // Radix marks its open content with data-state; the look is the same.
    await expect(dialog("radix")).toHaveAttribute("data-state", "open");
    const radixBox = await dialog("radix").boundingBox();
    expect(Math.abs((radixBox?.width ?? 0) - (baseBox?.width ?? 0))).toBeLessThan(6);
    expect(Math.abs((radixBox?.height ?? 0) - (baseBox?.height ?? 0))).toBeLessThan(2);
    await expect(a11y).toContainText(
      "Keyboard, screen reader and contrast tested on both primitives. Motion respects reduced-motion.",
    );
    // The choice is announced; the sample is a picture, so the page keeps its focus.
    await expect(a11y.locator("[aria-live=polite]")).toHaveText(
      "The Delete project? dialog, rendered on Radix.",
    );
    expect(await page.evaluate(() => document.activeElement?.tagName)).not.toBe("IFRAME");
  });

  test("switches between the primitives by itself, four seconds each, until one is chosen", async ({
    page,
  }) => {
    await page.goto("/");
    await hydrated(page);
    await expect(demo(page)).not.toHaveAttribute("data-cycling", "");
    await card(page, "a11y").scrollIntoViewIfNeeded();
    await expect(demo(page)).toHaveAttribute("data-cycling", "");
    await expect(frame(page)).toHaveAttribute("data-primitives", "base-ui");
    const started = Date.now();
    await expect(frame(page)).toHaveAttribute("data-primitives", "radix", { timeout: 6_000 });
    expect(Date.now() - started).toBeGreaterThan(3_000);
    await expect(demo(page).getByRole("radio", { name: "Radix" })).toBeChecked();
    // Moving by itself it says nothing to screen readers.
    await expect(demo(page).locator("[aria-live=polite]")).toHaveText("");
    await expect(frame(page)).toHaveAttribute("data-primitives", "base-ui", { timeout: 6_000 });

    await demo(page).getByRole("radio", { name: "Radix" }).click();
    await expect(demo(page)).not.toHaveAttribute("data-cycling", "");
    await page.waitForTimeout(4_600);
    await expect(frame(page)).toHaveAttribute("data-primitives", "radix");
  });

  test("shows the full terminal output, and nothing moving, with reduced motion", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await hydrated(page);
    await card(page, "update").scrollIntoViewIfNeeded();
    await expect(command(page)).toHaveText("npx kolamui update dialog");
    await expect(output(page).locator("li")).toHaveText(transcript);
    expect(await styleOf(output(page), "clip-path")).toBe("none");
    await expect(demo(page)).not.toHaveAttribute("data-cycling", "");
    await page.waitForTimeout(4_600);
    await expect(frame(page)).toHaveAttribute("data-primitives", "base-ui");
    expect(await runningLoops(section(page))).toBe(0);
    expect(await section(page).evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(
      0,
    );
  });

  test("links to the migration guide below the cards, the only place another kit is named", async ({
    page,
  }) => {
    await page.goto("/system/home-preview");
    const link = section(page).getByRole("link", {
      name: "Coming from shadcn/ui? Migrate in one command →",
    });
    await expect(link).toHaveAttribute("href", "/docs/migrate-from-shadcn");
    const mentions = await page
      .locator("main")
      .evaluate((el) => (el.textContent ?? "").match(/shadcn/gi)?.length ?? 0);
    expect(mentions).toBe(1);
  });
});
