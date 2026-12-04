import { expect, type Page, test } from "@playwright/test";

/** The colour a CSS variable resolves to, as the browser reports a background. */
const tokenColour = (page: Page, token: string) =>
  page.evaluate((name) => {
    const probe = document.createElement("span");
    probe.style.background = `var(${name})`;
    document.querySelector("main")?.append(probe);
    const colour = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return colour;
  }, token);

for (const primitives of ["base-ui", "radix"] as const) {
  test.describe(`US-CMP-21 Avatar (${primitives})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/preview/avatar?primitives=${primitives}`);
      await expect(page.locator("main[data-ready]")).toBeVisible();
    });

    test("is 20, 24, 32, 40 and 64 px at xs, sm, md, lg and xl", async ({ page }) => {
      const sizes: Record<string, number> = { xs: 20, sm: 24, md: 32, lg: 40, xl: 64 };
      for (const [size, px] of Object.entries(sizes)) {
        const box = await page.getByTestId(`avatar-${size}`).boundingBox();
        expect([box?.width, box?.height]).toEqual([px, px]);
      }
    });

    test('shows initials ("MI") when the image fails to load', async ({ page }) => {
      const broken = page.getByTestId("avatar-broken");
      await expect(broken.locator("[data-slot=avatar-fallback]")).toHaveText("MI");
      await expect(broken.locator("img")).toHaveCount(0);
      await expect(page.getByTestId("avatar-photo").locator("img")).toBeVisible();
    });

    test("gives a name the same tint from --avatar-1…3 on every page", async ({ page }) => {
      const tint = () =>
        page
          .getByTestId("avatar-md")
          .locator("[data-slot=avatar-fallback]")
          .evaluate((el) => getComputedStyle(el).backgroundColor);
      const first = await tint();
      const tokens = [
        await tokenColour(page, "--avatar-1"),
        await tokenColour(page, "--avatar-2"),
        await tokenColour(page, "--avatar-3"),
      ];
      expect(tokens).toContain(first);
      await page.goto(`/preview/avatar?primitives=${primitives}&mode=light`);
      await expect(page.locator("main[data-ready]")).toBeVisible();
      expect(await tint()).toBe(first);
    });

    test('shows 3 avatars then "+3" for 6 people with max 3', async ({ page }) => {
      const group = page.getByTestId("avatar-group");
      await expect(group.locator("[data-slot=avatar]")).toHaveCount(3);
      await expect(group.locator("[data-slot=avatar-overflow]")).toContainText("+3");
      const boxes = await group
        .locator("> *")
        .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().left));
      expect(boxes).toEqual([...boxes].sort((a, b) => a - b));
    });

    test("is not a Tab stop unless it links somewhere", async ({ page }) => {
      await page.keyboard.press("Tab");
      await expect(page.getByRole("link", { name: "Asha Kumar" })).toBeFocused();
    });
  });
}
