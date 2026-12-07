import { expect, type Page, test } from "@playwright/test";

// The changelog has no releases until the first public one, so the entries are checked on the
// states sheet, which renders the same page with sample releases.
const sheet = "/system/changelog-states";
const releases = (page: Page) => page.getByTestId("release");
const chips = (page: Page) => page.getByRole("group", { name: "Area" }).getByRole("button");

test.describe("US-SITE-22 Read releases by area", () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test("shows the title, the lead and, with nothing released yet, no area chips", async ({
    page,
  }) => {
    await page.goto("/changelog");
    await expect(page.getByRole("heading", { level: 1, name: "Changelog" })).toBeVisible();
    await expect(page.getByRole("main")).toContainText(
      "What’s new in Kolam UI, the CLI and Studio. Run npx kolamui diff to see which of your components have updates.",
    );
    await expect(page.getByText("No releases yet.")).toBeVisible();
    await expect(page.getByRole("group", { name: "Area" })).toHaveCount(0);
    await expect(page.getByRole("contentinfo")).toBeVisible();
    await expect(page.getByRole("banner")).toBeVisible();
  });

  test("shows the chips All, Components, Blocks, CLI, Studio and Figma once each has an entry", async ({
    page,
  }) => {
    await page.goto(sheet);
    await expect(chips(page)).toHaveText(["All", "Components", "Blocks", "CLI", "Studio", "Figma"]);
    await expect(chips(page).first()).toHaveAttribute("aria-pressed", "true");
  });

  test("shows each release's version over its date, its title and its tagged entries", async ({
    page,
  }) => {
    await page.goto(sheet);
    const first = releases(page).first();
    await expect(first.getByRole("link", { name: "Version 0.12.0" })).toHaveAttribute(
      "href",
      "#v0.12.0",
    );
    await expect(first.locator("time")).toHaveAttribute("datetime", "2026-12-01");
    await expect(first.getByRole("heading", { level: 2 })).toHaveText(
      "Planning kit and Studio presets",
    );
    await expect(first.getByRole("listitem")).toHaveCount(4);
    await expect(first.locator("[data-slot=badge]")).toHaveText([
      "New",
      "New",
      "Improved",
      "Fixed",
    ]);
    await expect(first.getByRole("listitem").last()).toContainText(
      "kolam add no longer overwrites an edited utils.ts.",
    );
    // The version sits above the date, to the left of the title.
    const version = await first.getByRole("link", { name: "Version 0.12.0" }).boundingBox();
    const date = await first.locator("time").boundingBox();
    const title = await first.getByRole("heading", { level: 2 }).boundingBox();
    expect(version?.y ?? 0).toBeLessThan(date?.y ?? 0);
    expect((version?.x ?? 0) + (version?.width ?? 0)).toBeLessThan(title?.x ?? 0);
  });

  test("writes dates in the reader's locale", async ({ browser }) => {
    for (const [locale, text] of [
      ["en-US", "December 1, 2026"],
      ["de-DE", "1. Dezember 2026"],
    ] as const) {
      const context = await browser.newContext({ locale });
      const page = await context.newPage();
      await page.goto(sheet);
      await expect(releases(page).first().locator("time")).toHaveText(text);
      await context.close();
    }
  });

  test("follows a breaking entry with a callout saying what to run", async ({ page }) => {
    await page.goto(sheet);
    const toast = releases(page).filter({ hasText: "Toast rewrite" });
    await expect(toast.locator("[data-slot=badge]").first()).toHaveText("Breaking");
    const callout = toast.locator("[data-slot=alert]");
    await expect(callout).toHaveAttribute("data-variant", "danger");
    await expect(callout).toContainText("Breaking change");
    await expect(callout).toContainText(
      "Run npx kolamui update toast — your local edits are kept and conflicts are marked.",
    );
    // A release without a breaking entry has no callout.
    await expect(releases(page).first().locator("[data-slot=alert]")).toHaveCount(0);
  });

  test("keeps only CLI entries for the CLI chip and remembers it in the URL", async ({ page }) => {
    await page.goto(sheet);
    await page.getByRole("button", { name: "CLI", exact: true }).click();
    await expect(page).toHaveURL(/\?area=cli$/);
    await expect(releases(page).locator("li:not([data-area=cli])")).toHaveCount(0);
    await expect(releases(page).getByRole("heading", { level: 2 })).toHaveText([
      "Planning kit and Studio presets",
      "MCP server",
      "Sample release 9",
      "Sample release 6",
      "Sample release 3",
    ]);
    // The Toast release has no CLI entry, so it and its callout are gone.
    await expect(page.getByText("Toast rewrite")).toHaveCount(0);
    await expect(page.locator("[data-slot=alert]")).toHaveCount(0);

    await page.reload();
    await expect(page.getByRole("button", { name: "CLI", exact: true })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(releases(page)).toHaveCount(5);

    await page.getByRole("button", { name: "All", exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`${sheet}$`));
    await expect(releases(page)).toHaveCount(10);
  });

  test("loads the next ten releases with Show older releases", async ({ page }) => {
    await page.goto(sheet);
    await expect(releases(page)).toHaveCount(10);
    const older = page.getByRole("button", { name: "Show older releases" });
    await older.focus();
    await page.keyboard.press("Enter");
    await expect(releases(page)).toHaveCount(12);
    await expect(releases(page).last()).toContainText("Sample release 1");
    await expect(older).toHaveCount(0);
  });

  test("opens a link to an older release with that release on the page", async ({ page }) => {
    await page.goto(`${sheet}#v0.1.0`);
    await expect(releases(page)).toHaveCount(12);
    await expect(page.locator("[id='v0.1.0']")).toBeInViewport();
  });

  test("picks an area by keyboard", async ({ page }) => {
    await page.goto(sheet);
    await chips(page).first().focus();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\?area=blocks$/);
    await expect(releases(page)).toHaveCount(1);
  });

  test("fits a phone without scrolling sideways", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const path of ["/changelog", sheet]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1, name: "Changelog" })).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    }
  });
});
