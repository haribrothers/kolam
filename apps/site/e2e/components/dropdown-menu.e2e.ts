import { expect, type Page, test } from "@playwright/test";
import { emulatePlatform } from "../support/platform";

// Measured once it has finished growing in.
const box = (page: Page, selector: string) =>
  page
    .locator(selector)
    .first()
    .evaluate(async (el) => {
      await Promise.all(el.getAnimations().map((animation) => animation.finished));
      return el.getBoundingClientRect().toJSON() as DOMRect;
    });

// The keys each key cap shows; the screen reader words beside them are left out.
const keysOf = (page: Page, name: string) =>
  page
    .getByRole("menuitem", { name })
    .locator("[data-slot=kbd-key]")
    .evaluateAll((keys) =>
      keys.map((key) => key.querySelector("[aria-hidden]")?.textContent ?? key.textContent),
    );

for (const primitives of ["base-ui", "radix"] as const) {
  test.describe(`US-CMP-15 DropdownMenu (${primitives})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/preview/dropdown-menu?primitives=${primitives}`);
      await expect(page.locator("main[data-ready]")).toBeVisible();
    });

    const openProject = async (page: Page, key = "Enter") => {
      await page.getByRole("button", { name: "Project actions" }).focus();
      await page.keyboard.press(key);
      await expect(page.getByRole("menu")).toBeVisible();
      await expect(page.getByRole("menuitem", { name: "Rename" })).toBeFocused();
    };

    for (const key of ["Enter", "Space", "ArrowDown"]) {
      test(`opens with ${key} and focuses the first item`, async ({ page }) => {
        await openProject(page, key);
      });
    }

    test('opens "Move to" with Right and closes it with Left', async ({ page }) => {
      await openProject(page);
      // Radix moves focus on a timer, so each press waits for the focus to land.
      await page.keyboard.press("ArrowDown");
      await expect(page.getByRole("menuitem", { name: "Duplicate" })).toBeFocused();
      await page.keyboard.press("ArrowDown");
      const moveTo = page.getByRole("menuitem", { name: "Move to" });
      await expect(moveTo).toBeFocused();
      await page.keyboard.press("ArrowRight");
      const submenu = page.getByRole("menu").nth(1);
      await expect(submenu).toBeVisible();
      await expect(submenu.getByRole("menuitem")).toHaveText(["Inbox", "Archive", "Drafts"]);
      await expect(submenu.getByRole("menuitem", { name: "Inbox" })).toBeFocused();
      // The submenu opens beside its item, to the right.
      const parent = await moveTo.evaluate((el) => el.getBoundingClientRect().right);
      expect(await submenu.evaluate((el) => el.getBoundingClientRect().left)).toBeGreaterThan(
        parent,
      );
      await page.keyboard.press("ArrowLeft");
      await expect(page.getByRole("menu")).toHaveCount(1);
      await expect(moveTo).toBeFocused();
    });

    test('jumps to "Duplicate" when "d" is typed', async ({ page }) => {
      await openProject(page);
      await page.keyboard.type("d");
      await expect(page.getByRole("menuitem", { name: "Duplicate" })).toBeFocused();
    });

    test("runs an action with Enter and returns focus to the trigger", async ({ page }) => {
      await openProject(page);
      await page.keyboard.press("ArrowDown");
      await expect(page.getByRole("menuitem", { name: "Duplicate" })).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(page.getByRole("menu")).toBeHidden();
      await expect(page.getByRole("status")).toHaveText("Last action: Duplicate");
      await expect(page.getByRole("button", { name: "Project actions" })).toBeFocused();
    });

    test("closes on Esc and returns focus to the trigger", async ({ page }) => {
      await openProject(page);
      await page.keyboard.press("Escape");
      await expect(page.getByRole("menu")).toBeHidden();
      await expect(page.getByRole("button", { name: "Project actions" })).toBeFocused();
    });

    test("toggles a checkbox item and stays open", async ({ page }) => {
      await page.getByRole("button", { name: "Columns" }).click();
      const status = page.getByRole("menuitemcheckbox", { name: "Status" });
      await expect(status).toHaveAttribute("aria-checked", "false");
      await status.click();
      await expect(status).toHaveAttribute("aria-checked", "true");
      await expect(page.getByRole("menu")).toBeVisible();
      await expect(status).toBeFocused();
      await page.keyboard.press("ArrowDown");
      await expect(page.getByRole("menuitemcheckbox", { name: "Updated" })).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(page.getByRole("menuitemcheckbox", { name: "Updated" })).toHaveAttribute(
        "aria-checked",
        "false",
      );
      await expect(page.getByRole("menu")).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(
        page.getByText("Showing Name, Owner, Status, sorted by last updated"),
      ).toBeVisible();
    });

    test("puts Delete last, after a separator, in the danger text colour", async ({ page }) => {
      await page.getByRole("button", { name: "Project actions" }).click();
      const menu = page.getByRole("menu");
      await expect(menu.getByRole("menuitem").last()).toHaveAccessibleName("Delete");
      const order = await menu.evaluate((el) =>
        [...el.querySelectorAll("[role=menuitem],[role=separator]")].map((n) => n.role),
      );
      expect(order.slice(-2)).toEqual(["separator", "menuitem"]);
      const [color, danger] = await page
        .getByRole("menuitem", { name: "Delete" })
        .evaluate((el) => {
          const probe = document.createElement("span");
          probe.style.color = "var(--color-danger-text)";
          document.body.append(probe);
          const expected = getComputedStyle(probe).color;
          probe.remove();
          return [getComputedStyle(el).color, expected];
        });
      expect(color).toBe(danger);
    });

    test("is at least 180 px wide and opens below its trigger", async ({ page }) => {
      const trigger = page.getByRole("button", { name: "Project actions" });
      const anchor = await trigger.evaluate((el) => el.getBoundingClientRect().toJSON() as DOMRect);
      await trigger.click();
      await expect(page.getByRole("menu")).toBeVisible();
      const popup = await box(page, "[data-slot=dropdown-menu-popup]");
      expect(popup.width).toBeGreaterThanOrEqual(180);
      expect(popup.top).toBeGreaterThanOrEqual(anchor.bottom);
    });

    test('shows "Ctrl D" for Duplicate on Windows', async ({ page }) => {
      await emulatePlatform(page, "Win32");
      await page.reload();
      await page.getByRole("button", { name: "Project actions" }).click();
      await expect.poll(() => keysOf(page, "Duplicate")).toEqual(["Ctrl", "D"]);
    });

    test('shows "⌘ D" for Duplicate on macOS', async ({ page }) => {
      await emulatePlatform(page, "MacIntel");
      await page.reload();
      await page.getByRole("button", { name: "Project actions" }).click();
      await expect.poll(() => keysOf(page, "Duplicate")).toEqual(["⌘", "D"]);
      await expect.poll(() => keysOf(page, "Rename")).toEqual(["F2"]);
    });
  });

  test.describe(`US-CMP-15 DropdownMenu on a phone (${primitives})`, () => {
    test.use({ viewport: { width: 375, height: 700 }, hasTouch: true });

    test("opens as a drawer from the bottom under 640 px", async ({ page }) => {
      await page.goto(`/preview/dropdown-menu?primitives=${primitives}`);
      await expect(page.locator("main[data-ready]")).toBeVisible();
      await page.getByRole("button", { name: "Project actions" }).click();
      await expect(page.getByRole("menu")).toBeVisible();
      await expect
        .poll(async () => {
          const popup = await box(page, "[data-slot=dropdown-menu-popup]");
          return [Math.round(popup.left), Math.round(popup.width), Math.round(popup.bottom)];
        })
        .toEqual([0, 375, 700]);
    });
  });
}
