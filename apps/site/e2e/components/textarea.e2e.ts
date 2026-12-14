import { expect, test } from "@playwright/test";
import { floatingLabelTests, leave } from "../support/floating-label";

test.describe("US-CMP-05 Textarea", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/preview/textarea");
  });

  test("grows past 3 lines up to 12 rows, then scrolls", async ({ page }) => {
    const about = page.getByRole("textbox", { name: "About your project" });
    const height = () => about.evaluate((el) => el.getBoundingClientRect().height);
    const lineHeight = await about.evaluate((el) =>
      Number.parseFloat(getComputedStyle(el).lineHeight),
    );
    const start = await height();
    await about.fill("one\ntwo\nthree");
    expect(await height()).toBe(start);
    await about.fill("one\ntwo\nthree\nfour\nfive");
    expect(await height()).toBe(start + 2 * lineHeight);
    await about.fill(Array.from({ length: 20 }, (_, i) => `line ${i + 1}`).join("\n"));
    expect(await height()).toBe(start + 9 * lineHeight);
    expect(await about.evaluate((el) => getComputedStyle(el).overflowY)).toBe("auto");
    expect(await about.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true);
  });

  test('shows "58 / 280" for a 58-character value', async ({ page }) => {
    const about = page.getByRole("textbox", { name: "About your project" });
    await about.fill("a".repeat(58));
    await expect(page.getByText("58 / 280")).toBeVisible();
  });

  test("submits with Cmd/Ctrl + Enter, and Enter alone adds a line", async ({ page }) => {
    const message = page.getByRole("textbox", { name: "Message" });
    await message.fill("Hello");
    await message.press("Enter");
    await message.pressSequentially("there");
    await expect(message).toHaveValue("Hello\nthere");
    await expect(page.getByRole("status")).toHaveCount(0);
    await message.press("ControlOrMeta+Enter");
    await expect(page.getByRole("status")).toHaveText("Sent");
  });

  test("shows the focus halo and the invalid halo", async ({ page }) => {
    const message = page.getByRole("textbox", { name: "Message" });
    await message.click();
    expect(await message.evaluate((el) => getComputedStyle(el).boxShadow)).toContain("inset");
    const summary = page.getByRole("textbox", { name: "Summary" });
    expect(await summary.evaluate((el) => getComputedStyle(el).boxShadow)).toContain(
      "0px 0px 0px 3px",
    );
  });
});

floatingLabelTests({
  item: "textarea",
  surface: "textarea",
  restsOn: "first-line",
  rise: async (field, page) => {
    await field.locator("textarea").fill("Can we move the launch to Friday?");
    await leave(page);
  },
});
