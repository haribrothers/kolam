import { expect, test } from "@playwright/test";

test.describe("US-CMP-25 Skeleton", () => {
  test('keeps the region aria-busy="true" until the content arrives', async ({ page }) => {
    await page.goto("/preview/skeleton");
    await expect(page.locator("main[data-ready]")).toBeVisible();
    const region = page.getByTestId("members");
    await expect(region).toHaveAttribute("aria-busy", "true");
    await page.getByRole("button", { name: "Show members" }).click();
    await expect(region).toHaveAttribute("aria-busy", "false");
    await expect(region).toContainText("Asha Kumar");
  });

  test("shimmers once per loop, and stops with reduced motion", async ({ page }) => {
    await page.goto("/preview/skeleton");
    await expect(page.locator("main[data-ready]")).toBeVisible();
    const sheen = () =>
      page
        .locator("[data-slot=skeleton]")
        .first()
        .evaluate((el) => {
          const after = getComputedStyle(el, "::after");
          return [after.animationName, after.animationDuration, after.display];
        });
    expect(await sheen()).toEqual(["kolam-shimmer", "1.6s", "block"]);
    await page.emulateMedia({ reducedMotion: "reduce" });
    const [name, , display] = await sheen();
    expect(name).toBe("none");
    expect(display).toBe("none");
  });
});
