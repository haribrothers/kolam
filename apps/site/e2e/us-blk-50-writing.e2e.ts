import { expect, type Page, test } from "@playwright/test";
import { onPhone, openTemplate, sideways } from "./support/template-preview";
import { measureTouchTargets } from "./support/touch-targets";

const rows = (page: Page) =>
  page.getByRole("region", { name: "More writing" }).locator("[data-slot=item]");

test.describe("US-BLK-50 The blog's writing", () => {
  test("opens a post from anywhere on its row, without loading the page again", async ({
    page,
  }) => {
    await openTemplate(page, "blog");
    await page.evaluate(() => {
      document.documentElement.dataset.stayed = "";
    });
    const row = rows(page).filter({ hasText: "Motion with a reason" });
    const box = await row.boundingBox();
    if (!box) throw new Error("The row isn't on the page.");
    // Its lower end, over neither the date nor the title.
    await row.click({ position: { x: box.width - 12, y: box.height - 8 } });
    await expect(page).toHaveURL(/\/preview\/posts\/motion-with-a-reason$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Motion with a reason");
    await expect(
      page.getByRole("heading", { level: 2, name: "Four times are enough" }),
    ).toBeVisible();
    await expect(page.locator("html[data-stayed]")).toHaveCount(1);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
    await page.goBack();
    await expect(rows(page)).toHaveCount(5);
  });

  test("opens the newest post from its cover", async ({ page }) => {
    await openTemplate(page, "blog");
    const cover = await page.locator("article [data-slot=cover-art]").boundingBox();
    if (!cover) throw new Error("The cover isn't on the page.");
    await page.mouse.click(cover.x + cover.width / 2, cover.y + cover.height / 2);
    await expect(page).toHaveURL(/\/what-a-kolam-taught-me-about-design-tokens$/);
  });

  test("picks a topic with the keyboard", async ({ page }) => {
    await openTemplate(page, "blog");
    await page.getByRole("button", { name: "All", exact: true }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("button", { name: "Tokens" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(rows(page)).toHaveCount(2);
  });

  test("puts a row's parts side by side on a desktop and under each other on a phone", async ({
    page,
  }) => {
    await openTemplate(page, "blog");
    const first = rows(page).first();
    const titleBesideDate = () =>
      first.evaluate((row) => {
        const date = row.querySelector("time")?.getBoundingClientRect();
        const title = row.querySelector("[data-slot=item-title]")?.getBoundingClientRect();
        return date && title ? title.left > date.right : undefined;
      });
    await expect.poll(titleBesideDate).toBe(true);
    await page.setViewportSize({ width: 390, height: 844 });
    await expect.poll(titleBesideDate).toBe(false);
    await expect.poll(() => sideways(page)).toBeLessThanOrEqual(0);
  });

  test("has targets of 44 px on a touch screen", async ({ browser }) => {
    await onPhone(browser, async (page) => {
      await openTemplate(page, "blog");
      expect(await measureTouchTargets(page, "blog")).toEqual([]);
    });
  });
});
