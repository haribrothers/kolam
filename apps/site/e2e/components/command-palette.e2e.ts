import { expect, type Page, test } from "@playwright/test";

const open = async (page: Page) => {
  await page.keyboard.press("ControlOrMeta+k");
  await expect(page.getByRole("dialog", { name: "Command palette" })).toBeVisible();
};

for (const primitives of ["base-ui", "radix"] as const) {
  test.describe(`US-CMP-19 CommandPalette (${primitives})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/preview/command-palette?primitives=${primitives}`);
      await expect(page.locator("main[data-ready]")).toBeVisible();
    });

    test("Cmd/Ctrl + K opens it with focus in the input, 560 px wide", async ({ page }) => {
      await open(page);
      await expect(page.getByRole("combobox", { name: "Search commands" })).toBeFocused();
      // Measured once the dialog has finished scaling in.
      const palette = page.locator("[data-slot=command-palette]");
      await expect
        .poll(async () => Math.round((await palette.boundingBox())?.width ?? 0))
        .toBe(560);
    });

    test("Down then Enter runs the highlighted command and closes", async ({ page }) => {
      await open(page);
      await page.keyboard.press("ArrowDown");
      await expect(page.getByRole("option", { name: "Theme editor" })).toHaveAttribute(
        "aria-selected",
        "true",
      );
      await page.keyboard.press("Enter");
      await expect(page.getByRole("dialog")).toBeHidden();
      await expect(page.getByText("Ran: Theme editor")).toBeVisible();
    });

    test('groups the results for "the" under Pages and Actions, and announces the count', async ({
      page,
    }) => {
      await open(page);
      await page.keyboard.type("the");
      const pages = page.getByRole("group", { name: "Pages" });
      const actions = page.getByRole("group", { name: "Actions" });
      await expect(pages.getByRole("option")).toHaveText(["Theme editor", "Themes gallery"]);
      await expect(actions.getByRole("option")).toHaveCount(1);
      await expect(actions.getByRole("option", { name: "Toggle theme" })).toBeVisible();
      await expect(page.getByRole("status").filter({ hasText: "results" })).toHaveText("3 results");
      await page.keyboard.press("Enter");
      await expect(page.getByText("Ran: Theme editor")).toBeVisible();
    });

    test('shows No results for "zebra" with the hint', async ({ page }) => {
      await open(page);
      await page.keyboard.type("zebra");
      await expect(page.getByText('No results for "zebra"')).toBeVisible();
      await expect(page.getByText("Try a page name or an action.")).toBeVisible();
      await expect(page.getByRole("option")).toHaveCount(0);
    });

    test("shows 8 of more than 8 results and scrolls the rest", async ({ page }) => {
      await open(page);
      const list = page.getByRole("listbox", { name: "Commands" });
      await expect(list.getByRole("option")).toHaveCount(13);
      const visible = await list.evaluate((el) => {
        const box = el.getBoundingClientRect();
        return [...el.querySelectorAll("[role=option]")].filter((option) => {
          const r = option.getBoundingClientRect();
          return r.top >= box.top - 0.5 && r.bottom <= box.bottom + 0.5;
        }).length;
      });
      expect(visible).toBe(8);
      expect(await list.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true);
      // Moving past the eighth result scrolls it into view.
      for (let i = 0; i < 10; i++) await page.keyboard.press("ArrowDown");
      const highlighted = page.getByRole("option", { name: "Team members" });
      await expect(highlighted).toHaveAttribute("aria-selected", "true");
      await expect(highlighted).toBeInViewport();
    });

    test('shows "↑↓ move", "↵ open" and "esc close" in the footer', async ({ page }) => {
      await open(page);
      const footer = page.locator("[data-slot=command-palette-footer]");
      await expect(footer).toContainText("↑↓ move");
      await expect(footer).toContainText("↵ open");
      await expect(footer).toContainText("esc close");
    });

    test("Esc closes it", async ({ page }) => {
      await open(page);
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog")).toBeHidden();
    });
  });
}
