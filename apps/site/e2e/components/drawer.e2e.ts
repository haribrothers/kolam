import { type CDPSession, expect, type Page, test } from "@playwright/test";

const rect = (page: Page, selector: string) =>
  page
    .locator(selector)
    .first()
    .evaluate((el) => el.getBoundingClientRect().toJSON() as DOMRect);

/** Waits until the drawer stops moving. */
async function settled(page: Page) {
  let last = "";
  await expect
    .poll(
      async () => {
        const r = await rect(page, "[data-slot=drawer-content]");
        const now = `${Math.round(r.top)},${Math.round(r.height)}`;
        const still = now === last;
        last = now;
        return still;
      },
      { intervals: [150] },
    )
    .toBe(true);
}

/** Drags with one finger, as on a touch screen. */
async function touchDrag(client: CDPSession, x: number, fromY: number, toY: number, steps = 8) {
  await client.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x, y: fromY }],
  });
  for (let i = 1; i <= steps; i++) {
    await client.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x, y: fromY + ((toY - fromY) * i) / steps }],
    });
  }
  await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
}

for (const primitives of ["base-ui", "radix"] as const) {
  test.describe(`US-CMP-13 Drawer on a phone (${primitives})`, () => {
    test.use({ viewport: { width: 375, height: 700 }, hasTouch: true });

    test.beforeEach(async ({ page }) => {
      await page.goto(`/preview/drawer?primitives=${primitives}`);
      await expect(page.locator("main[data-ready]")).toBeVisible();
    });

    test("fits short content, and stops at 90 % of the screen for long content", async ({
      page,
    }) => {
      await page.getByRole("button", { name: "Sort" }).click();
      await expect(page.getByRole("dialog", { name: "Sort by" })).toBeVisible();
      await settled(page);
      const short = await rect(page, "[data-slot=drawer-content]");
      expect(Math.round(short.bottom)).toBe(700);
      expect(short.height).toBeLessThan(700 * 0.9);
      // The panel is as tall as what it holds.
      const content = await page
        .locator("[data-slot=drawer-content]")
        .evaluate((el) => el.scrollHeight);
      expect(Math.abs(short.height - content)).toBeLessThanOrEqual(1);
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog")).toBeHidden();

      await page.getByRole("button", { name: "Order history" }).click();
      await expect(page.getByRole("dialog", { name: "Order history" })).toBeVisible();
      await settled(page);
      const tall = await rect(page, "[data-slot=drawer-content]");
      expect(Math.round(tall.height)).toBe(630);
      expect(Math.round(tall.bottom)).toBe(700);
    });

    test("closes when the handle is swiped down", async ({ page }) => {
      const trigger = page.getByRole("button", { name: "Sort" });
      await trigger.click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await settled(page);
      const handle = await rect(page, "[data-slot=drawer-handle]");
      const client = await page.context().newCDPSession(page);
      await touchDrag(client, handle.x + handle.width / 2, handle.y + handle.height / 2, 690);
      await expect(page.getByRole("dialog")).toBeHidden();
    });

    test("springs back after a short drag on the handle", async ({ page }) => {
      await page.getByRole("button", { name: "Order history" }).click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await settled(page);
      const before = await rect(page, "[data-slot=drawer-content]");
      const handle = await rect(page, "[data-slot=drawer-handle]");
      const x = handle.x + handle.width / 2;
      const y = handle.y + handle.height / 2;
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x, y + 60, { steps: 6 });
      // The panel follows the pointer while it is held.
      await expect
        .poll(async () => Math.round((await rect(page, "[data-slot=drawer-content]")).top))
        .toBe(Math.round(before.top + 60));
      await page.waitForTimeout(200);
      await page.mouse.up();
      await expect(page.getByRole("dialog")).toBeVisible();
      await expect
        .poll(async () => Math.round((await rect(page, "[data-slot=drawer-content]")).top))
        .toBe(Math.round(before.top));
    });

    test("opens at half and settles at full when the handle is dragged up past half", async ({
      page,
    }) => {
      await page.getByRole("button", { name: "Filters" }).click();
      const drawer = page.getByRole("dialog", { name: "Filters" });
      await expect(drawer).toBeVisible();
      await settled(page);
      // Half shows 350 px of the 700 px screen; full is 90 %, 630 px.
      const half = await rect(page, "[data-slot=drawer-content]");
      expect(Math.round(half.top)).toBe(350);
      await expect(drawer).toHaveAttribute("data-snap-index", "0");
      const handle = await rect(page, "[data-slot=drawer-handle]");
      const x = handle.x + handle.width / 2;
      const y = handle.y + handle.height / 2;
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x, y - 200, { steps: 10 });
      await page.waitForTimeout(200);
      await page.mouse.up();
      await expect(drawer).toHaveAttribute("data-snap-index", "1");
      await settled(page);
      expect(Math.round((await rect(page, "[data-slot=drawer-content]")).top)).toBe(70);
    });

    test("keeps its footer above the bottom safe area", async ({ page }) => {
      const client = await page.context().newCDPSession(page);
      await page.evaluate(() => {
        const meta = document.querySelector("meta[name=viewport]");
        meta?.setAttribute("content", "width=device-width, initial-scale=1, viewport-fit=cover");
      });
      await client.send("Emulation.setSafeAreaInsetsOverride", {
        insets: { top: 0, left: 0, right: 0, bottom: 34 },
      });
      await page.getByRole("button", { name: "Sort" }).click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await settled(page);
      const footer = await rect(page, "[data-slot=drawer-footer]");
      expect(footer.bottom).toBeLessThanOrEqual(700 - 34 + 0.5);
      const panel = await rect(page, "[data-slot=drawer-content]");
      expect(Math.round(panel.bottom)).toBe(700);
    });

    test("leaves the page interactive with no scrim when non-modal", async ({ page }) => {
      await page.getByRole("button", { name: "Now playing" }).click();
      const drawer = page.getByRole("dialog", { name: "Now playing" });
      await expect(drawer).toBeVisible();
      await expect(page.locator("[data-slot=drawer-backdrop]")).toHaveCount(0);
      await page.getByRole("button", { name: "Add to cart" }).click();
      await expect(page.getByRole("status")).toHaveText("1 in cart");
      await expect(drawer).toBeVisible();
      await page.getByRole("button", { name: "Close player" }).click();
      await expect(drawer).toBeHidden();
    });

    test("closes on Esc and returns focus to the trigger", async ({ page }) => {
      const trigger = page.getByRole("button", { name: "Sort" });
      await trigger.click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog")).toBeHidden();
      await expect(trigger).toBeFocused();
    });
  });
}
