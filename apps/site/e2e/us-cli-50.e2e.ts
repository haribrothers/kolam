import { expect, test } from "./support/test";

const sections = [
  "How Kolam knows what you changed",
  "Updates that merge on their own",
  "Your theme block",
  "Conflicts and the merge view",
  "Without a terminal UI",
  "Backups and restore",
];

test.describe("US-CLI-50 Read the Merging updates docs page", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test.beforeEach(async ({ page }) => {
    await page.goto("/docs/merging-updates");
  });

  test("shows its sections in order, on the page and in the outline", async ({ page }) => {
    await expect(page.getByRole("heading", { level: 1, name: "Merging updates" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2 })).toHaveText(sections);
    const outline = page.getByRole("navigation", { name: "On this page" }).last();
    await expect(outline.getByRole("link")).toHaveText(sections);
  });

  test("explains the three versions with a kolam.lock entry", async ({ page }) => {
    const main = page.locator("main");
    await expect(main).toContainText("The version in kolam.lock");
    await expect(main).toContainText("Your file");
    await expect(main).toContainText("The new version");
    await expect(main).toContainText('"lockfileVersion": 1');
    await expect(main).toContainText('"components/ui/button.tsx": "sha256-');
  });

  test("shows the merge view as a picture with alt text, the keys and the rule", async ({
    page,
  }) => {
    const picture = page.locator("[data-merge-view]");
    await expect(picture).toHaveAttribute("role", "img");
    expect((await picture.getAttribute("aria-label"))?.length ?? 0).toBeGreaterThan(80);
    await expect(picture).toContainText("kolam merge components/ui/button.tsx · 1.3.0 → 1.4.0");
    await expect(picture).toContainText("[m] Mine  [t] Theirs  [b] Both");

    const keys = page.getByRole("list", { name: "Keys" }).getByRole("listitem");
    await expect(keys).toHaveCount(6);
    for (const [i, label] of [
      "hunk",
      "mine",
      "theirs",
      "both",
      "open in $EDITOR",
      "apply",
    ].entries()) {
      await expect(keys.nth(i)).toContainText(label);
      await expect(keys.nth(i).locator("kbd").first()).toBeVisible();
    }
    await expect(
      page.getByText("Nothing is written until you apply. Quit leaves every file as it was."),
    ).toBeVisible();
  });

  test("lists what to do without a terminal UI, and how to restore", async ({ page }) => {
    const flags = page.getByRole("table").filter({ hasText: "--no-tui" });
    await expect(flags.locator("tbody tr td:first-child")).toHaveText([
      "--yes",
      "--prefer yours",
      "--prefer registry",
      "--no-tui",
      "exit code 2",
    ]);
    const restore = page.getByRole("table").filter({ hasText: "kolam restore button" });
    await expect(restore.locator("tbody tr td:first-child")).toHaveText([
      "kolam restore",
      "kolam restore button",
      "kolam restore <timestamp>",
    ]);
    for (const row of await restore.locator("tbody tr td:last-child").all()) {
      expect(((await row.textContent()) ?? "").length).toBeGreaterThan(20);
    }
  });

  test("links to the pages before and after it", async ({ page }) => {
    const pager = page.getByRole("navigation", { name: "Previous and next pages" });
    await expect(pager.getByRole("link", { name: "CLI reference" })).toHaveAttribute(
      "href",
      "/docs/cli",
    );
    await expect(pager.getByRole("link", { name: "Migrate from shadcn/ui" })).toHaveAttribute(
      "href",
      "/docs/migrate-from-shadcn",
    );
  });

  test("the merge view scrolls inside its frame on a phone", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
      ),
    ).toBe(true);
    const picture = page.locator("[data-merge-view]");
    expect(await picture.evaluate((node) => node.scrollWidth > node.clientWidth)).toBe(true);
    await picture.focus();
    await expect(picture).toBeFocused();
  });
});
