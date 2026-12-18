import { expect, type Page, test } from "@playwright/test";

const menuButton = (page: Page) => page.getByRole("button", { name: "Open menu" });
const sheet = (page: Page) => page.getByRole("dialog", { name: "Menu" });

test.describe("US-SITE-10 phone menu", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test("slides in from the right with each group as a heading over its pages, and the theme toggle", async ({
    page,
  }) => {
    await page.goto("/docs/installation");
    await menuButton(page).click();
    await expect(sheet(page)).toBeVisible();
    const nav = sheet(page).getByRole("navigation", { name: "Main" });
    await expect(nav.getByRole("link")).toHaveText([
      "Docs",
      "Components",
      "Tables",
      "Charts",
      "Motion",
      "Effects",
      "Backgrounds",
      "Interactions",
      "Themes",
      "Looks",
      "Type",
      "Icons",
      "Illustrations",
      "Avatars",
      "Blocks",
    ]);
    // Blocks is a link of its own until Templates joins it in a Patterns group.
    await expect(nav.getByRole("heading", { level: 2 })).toHaveText([
      "Data",
      "Animation",
      "Styling",
      "Graphics",
    ]);
    await expect(nav.getByRole("list", { name: "Graphics" }).getByRole("link")).toHaveText([
      "Icons",
      "Illustrations",
      "Avatars",
    ]);
    await expect(sheet(page).getByRole("link", { name: "Docs" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    for (const [name, href] of [
      ["Tables", "/data/tables"],
      ["Charts", "/data/charts"],
      ["Motion", "/motion"],
      ["Effects", "/effects"],
      ["Backgrounds", "/backgrounds"],
      ["Interactions", "/interactions"],
      ["Looks", "/looks"],
      ["Type", "/type"],
      ["Avatars", "/avatars"],
    ] as const) {
      await expect(sheet(page).getByRole("link", { name, exact: true })).toHaveAttribute(
        "href",
        href,
      );
    }
    await expect(sheet(page).getByRole("button", { name: "Dark mode" })).toBeVisible();
    await expect(sheet(page).getByRole("link", { name: "Star Kolam on GitHub" })).toBeVisible();
    // Pricing and Open Studio sit at the foot once their phases ship, like the header's.
    await expect(sheet(page).getByRole("link", { name: "Open Studio" })).toHaveCount(0);
    await expect(sheet(page).getByRole("link", { name: "Pricing" })).toHaveCount(0);
    await expect(sheet(page).getByRole("link", { name: "Studio" })).toHaveCount(0);
    await page.waitForTimeout(400);
    const box = await sheet(page).boundingBox();
    expect(Math.round((box?.x ?? 0) + (box?.width ?? 0))).toBe(390);
  });

  test("marks the current page under its group", async ({ page }) => {
    for (const [path, name] of [
      ["/data/tables", "Tables"],
      ["/motion", "Motion"],
      ["/effects/marquee", "Effects"],
      ["/looks", "Looks"],
      ["/illustrations", "Illustrations"],
    ] as const) {
      await page.goto(path);
      await menuButton(page).click();
      await expect(sheet(page).getByRole("link", { name, exact: true })).toHaveAttribute(
        "aria-current",
        "page",
      );
      await expect(
        sheet(page).getByRole("navigation", { name: "Main" }).locator("[aria-current]"),
      ).toHaveCount(1);
      await page.keyboard.press("Escape");
    }
  });

  test("closes on Esc and gives focus back to the menu button", async ({ page }) => {
    await page.goto("/");
    await menuButton(page).click();
    await expect(sheet(page)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(sheet(page)).toBeHidden();
    await expect(menuButton(page)).toBeFocused();
  });

  test("closes when the scrim is tapped", async ({ page }) => {
    await page.goto("/");
    await menuButton(page).click();
    await expect(sheet(page)).toBeVisible();
    // The sheet is at most 360 px wide, so the left edge of the screen is scrim.
    await page.mouse.click(10, 400);
    await expect(sheet(page)).toBeHidden();
    await expect(menuButton(page)).toBeFocused();
  });

  test("closes when a link is tapped and goes there", async ({ page }) => {
    await page.goto("/");
    await menuButton(page).click();
    await sheet(page).getByRole("link", { name: "Docs" }).click();
    await expect(page).toHaveURL(/\/docs$/);
    await expect(sheet(page)).toBeHidden();
  });

  test("keeps Tab inside the open sheet", async ({ page }) => {
    await page.goto("/");
    await menuButton(page).click();
    await expect(sheet(page)).toBeVisible();
    const focusInside = () => sheet(page).evaluate((node) => node.contains(document.activeElement));
    await expect.poll(focusInside).toBe(true);
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press("Tab");
      await expect.poll(focusInside).toBe(true);
    }
    // From the last control, Tab wraps to the first and Shift+Tab goes back.
    const close = sheet(page).getByRole("button", { name: "Close", exact: true });
    await close.focus();
    await page.keyboard.press("Tab");
    await expect(sheet(page).getByRole("link", { name: "Docs" })).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(close).toBeFocused();
  });

  test("fades in quickly instead of sliding under reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await menuButton(page).click();
    await expect(sheet(page)).toBeVisible();
    const motion = await sheet(page).evaluate((node) => {
      const style = getComputedStyle(node);
      return { property: style.transitionProperty, duration: style.transitionDuration };
    });
    expect(motion.property).toBe("opacity");
    expect(motion.duration).toBe("0.12s");
  });

  test("slides at the slow duration when motion is allowed", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/");
    await menuButton(page).click();
    const motion = await sheet(page).evaluate((node) => getComputedStyle(node).transitionDuration);
    expect(motion).toBe("0.32s");
  });

  test("closes when the screen turns wide enough for the full header", async ({ page }) => {
    await page.goto("/");
    await menuButton(page).click();
    await expect(sheet(page)).toBeVisible();
    await page.setViewportSize({ width: 1100, height: 700 });
    await expect(sheet(page)).toBeHidden();
  });
});
