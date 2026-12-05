import { expect, type Page, test } from "@playwright/test";
import { emulatePlatform } from "../support/platform";

const trigger = (page: Page, name: string) =>
  page.getByRole("menubar", { name: "Editor" }).getByRole("menuitem", { name, exact: true });

// The keys each key cap shows; the screen reader words beside them are left out.
const keysOf = (page: Page, name: string) =>
  page
    .getByRole("menu")
    .getByRole("menuitem", { name, exact: true })
    .locator("[data-slot=kbd-key]")
    .evaluateAll((keys) =>
      keys.map((key) => key.querySelector("[aria-hidden]")?.textContent ?? key.textContent),
    );

const openEdit = async (page: Page) => {
  await trigger(page, "Edit").focus();
  await page.keyboard.press("ArrowDown");
  await expect(trigger(page, "Edit")).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByRole("menuitem", { name: "Undo" })).toBeFocused();
};

for (const primitives of ["base-ui", "radix"] as const) {
  test.describe(`US-CMP-17 Menubar (${primitives})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/preview/menubar?primitives=${primitives}`);
      await expect(page.locator("main[data-ready]")).toBeVisible();
    });

    test('shows "File · Edit · View · Help" with 28 px triggers', async ({ page }) => {
      const bar = page.getByRole("menubar", { name: "Editor" });
      await expect(bar.getByRole("menuitem")).toHaveText(["File", "Edit", "View", "Help"]);
      expect(await trigger(page, "File").evaluate((el) => el.getBoundingClientRect().height)).toBe(
        28,
      );
    });

    test('with "Edit" open, Right opens "View" and closes "Edit"', async ({ page }) => {
      await openEdit(page);
      await page.keyboard.press("ArrowRight");
      await expect(trigger(page, "View")).toHaveAttribute("aria-expanded", "true");
      await expect(trigger(page, "Edit")).toHaveAttribute("aria-expanded", "false");
      await expect(page.getByRole("menu")).toHaveCount(1);
      await expect(page.getByRole("menuitemcheckbox", { name: "Show ruler" })).toBeVisible();
      await expect(page.getByRole("menuitem", { name: "Undo" })).toBeHidden();
    });

    test("Left moves back and Esc closes", async ({ page }) => {
      await openEdit(page);
      await page.keyboard.press("ArrowLeft");
      await expect(trigger(page, "File")).toHaveAttribute("aria-expanded", "true");
      await expect(page.getByRole("menuitem", { name: "New file" })).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(page.getByRole("menu")).toHaveCount(0);
      await expect(trigger(page, "File")).toBeFocused();
    });

    test("runs an action from the keyboard", async ({ page }) => {
      await openEdit(page);
      await page.keyboard.press("ArrowDown");
      await expect(page.getByRole("menuitem", { name: "Cut" })).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(page.getByRole("status")).toHaveText("Last action: Cut");
    });

    test('shows "Ctrl Z" on Windows', async ({ page }) => {
      await emulatePlatform(page, "Win32");
      await page.reload();
      await expect(page.locator("main[data-ready]")).toBeVisible();
      await openEdit(page);
      await expect.poll(() => keysOf(page, "Undo")).toEqual(["Ctrl", "Z"]);
      await expect.poll(() => keysOf(page, "Copy")).toEqual(["Ctrl", "C"]);
    });

    test('shows "⌘ Z" on macOS', async ({ page }) => {
      await emulatePlatform(page, "MacIntel");
      await page.reload();
      await expect(page.locator("main[data-ready]")).toBeVisible();
      await openEdit(page);
      await expect.poll(() => keysOf(page, "Undo")).toEqual(["⌘", "Z"]);
      await expect.poll(() => keysOf(page, "Redo")).toEqual(["⇧", "⌘", "Z"]);
    });
  });
}
