import { expect, type Page, test } from "@playwright/test";
import { openTemplate } from "./support/template-preview";

const side = (page: Page) => page.getByRole("complementary", { name: "About Meera Iyer" });

test.describe("US-BLK-51 Beside the blog's writing", () => {
  test("stands beside the posts from 1024 px, and under them below that", async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 900 });
    await openTemplate(page, "blog");
    const list = page.getByRole("region", { name: "More writing" });
    const place = async () => {
      const [posts, column] = [await list.boundingBox(), await side(page).boundingBox()];
      if (!posts || !column) return "missing";
      if (column.x >= posts.x + posts.width) return "beside";
      return column.y >= posts.y + posts.height ? "under" : "over";
    };
    await expect.poll(place).toBe("beside");
    await page.setViewportSize({ width: 1023, height: 900 });
    await expect.poll(place).toBe("under");
  });

  test("brings the email field into view from the header on a phone", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openTemplate(page, "blog");
    const email = side(page).getByRole("textbox", { name: "Email" });
    await expect(email).not.toBeInViewport();
    await page.getByRole("banner").getByRole("button", { name: "Subscribe" }).click();
    await expect(email).toBeFocused();
    await expect(email).toBeInViewport({ ratio: 1 });
  });

  test("asks for a real address, then thanks the reader in the form's place", async ({ page }) => {
    await openTemplate(page, "blog");
    await page.getByRole("banner").getByRole("button", { name: "Subscribe" }).click();
    await page.keyboard.type("reader@");
    await page.keyboard.press("Enter");
    await expect(
      side(page).getByText("Enter an email address like name@company.com."),
    ).toBeVisible();
    await expect(side(page).getByRole("textbox", { name: "Email" })).toBeFocused();
    await page.keyboard.type("example.com");
    await page.keyboard.press("Enter");
    const thanks = side(page).getByText("Thanks. Check your inbox to confirm.");
    await expect(thanks).toBeFocused();
    await expect(side(page).getByRole("textbox")).toHaveCount(0);
  });
});
