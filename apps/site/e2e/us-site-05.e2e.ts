import { expect, type Page, test } from "@playwright/test";

const section = (page: Page) => page.locator("section[aria-labelledby=why-title]");
const card = (page: Page, id: string) => section(page).locator(`[data-card=${id}]`);
const command = (page: Page) => card(page, "update").locator("[data-slot=terminal-command]");
const output = (page: Page) => card(page, "update").locator("[data-slot=terminal-output] li");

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
  });

  test("types the update command, then shows its output, when the card is in view", async ({
    page,
  }) => {
    await page.goto("/");
    await card(page, "update").scrollIntoViewIfNeeded();
    await expect
      .poll(async () => (await command(page).textContent())?.length ?? 0, { timeout: 3_000 })
      .toBeLessThan("npx kolamui update dialog".length);
    await expect(command(page)).toHaveText("npx kolamui update dialog", { timeout: 10_000 });
    await expect(output(page)).toHaveText(transcript, { timeout: 10_000 });
    await expect(card(page, "update")).toContainText(
      "Your copy stays yours. kolam diff shows what changed upstream, and updates merge around your edits.",
    );
  });

  test("pauses the terminal loop while the card is off screen", async ({ page }) => {
    await page.goto("/");
    await card(page, "update").scrollIntoViewIfNeeded();
    await expect(command(page)).toHaveText("npx kolamui update dialog", { timeout: 10_000 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(300);
    const before = [await command(page).textContent(), await output(page).count()];
    await page.waitForTimeout(4_500);
    expect([await command(page).textContent(), await output(page).count()]).toEqual(before);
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

  test("leaves the kits card out while no kit has shipped, keeping the others in order", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(card(page, "kits")).toHaveCount(0);
    await expect(section(page).getByRole("heading", { level: 3 })).toHaveText([
      "Update without losing your edits",
      "One theme everywhere",
      "Accessible by default",
    ]);
  });

  test("re-renders the Delete project? sample on the chosen primitive with the same look", async ({
    page,
  }) => {
    await page.goto("/");
    const a11y = card(page, "a11y");
    await a11y.scrollIntoViewIfNeeded();
    const frame = a11y.locator("iframe");
    const dialog = () => a11y.frameLocator("iframe").locator("[data-slot=alert-dialog-content]");
    await expect(frame).toHaveAttribute("data-primitives", "base-ui");
    await expect(dialog()).toContainText("Delete project?");
    await expect(a11y.frameLocator("iframe").locator("main")).toHaveAttribute(
      "data-primitives",
      "base-ui",
    );
    const baseBox = await dialog().boundingBox();

    await a11y.getByRole("radio", { name: "Radix" }).click();
    await expect(frame).toHaveAttribute("data-primitives", "radix");
    await expect(a11y.frameLocator("iframe").locator("main")).toHaveAttribute(
      "data-primitives",
      "radix",
    );
    await expect(dialog()).toContainText("Delete project?");
    // Radix marks its open content with data-state; the look is the same.
    await expect(dialog()).toHaveAttribute("data-state", "open");
    const radixBox = await dialog().boundingBox();
    expect(Math.abs((radixBox?.width ?? 0) - (baseBox?.width ?? 0))).toBeLessThan(6);
    expect(Math.abs((radixBox?.height ?? 0) - (baseBox?.height ?? 0))).toBeLessThan(2);
    await expect(a11y).toContainText(
      "Keyboard, screen reader and contrast tested on both primitives. Motion respects reduced-motion.",
    );
    // The sample is a picture: the page keeps its scroll position and focus.
    expect(await page.evaluate(() => document.activeElement?.tagName)).not.toBe("IFRAME");
  });

  test("shows the full terminal output without typing, and nothing moving, with reduced motion", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await card(page, "update").scrollIntoViewIfNeeded();
    await expect(command(page)).toHaveText("npx kolamui update dialog");
    await expect(output(page)).toHaveText(transcript);
    await page.waitForTimeout(1_500);
    await expect(output(page)).toHaveText(transcript);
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
