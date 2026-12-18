import { expect, test } from "@playwright/test";
import { gridOf, openBlock, place } from "./support/block-preview";

test.describe("US-BLK-23 Footer with a newsletter form", () => {
  test("makes the link columns 2 × 2 under the newsletter below 768 px", async ({ page }) => {
    const block = await openBlock(page, "footer-02");
    const columns = block.getByRole("navigation").locator("> ul > li");
    expect(await gridOf(columns)).toEqual({ columns: 4, rows: 1 });
    for (const width of [767, 390]) {
      await page.setViewportSize({ width, height: 900 });
      expect(await gridOf(columns), `${width} px`).toEqual({ columns: 2, rows: 2 });
      expect((await place(columns.first())).y).toBeGreaterThan(
        (await place(block.getByRole("button", { name: "Subscribe" }))).bottom,
      );
    }
  });

  test("takes an address in the gallery's sandbox, which can't submit a form", async ({ page }) => {
    await page.goto("/blocks/cta-faq-footers");
    const frame = page.locator('[data-block="footer-02"]');
    await frame.scrollIntoViewIfNeeded();
    const footer = frame.frameLocator("iframe");
    await expect(footer.locator("main[data-ready]")).toBeVisible();
    const email = footer.getByRole("textbox", { name: "Email" });
    await footer.getByRole("button", { name: "Subscribe" }).click();
    await expect(email).toBeFocused();
    await expect(footer.getByText("Enter an email address like name@company.com.")).toBeVisible();
    await email.fill("ana@northwindlabs.example");
    await email.press("Enter");
    await expect(footer.getByText("Thanks. Check your inbox to confirm.")).toBeVisible();
  });
});
