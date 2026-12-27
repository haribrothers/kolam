import { expect, type Page, test } from "@playwright/test";

async function openSearch(page: Page) {
  await page.goto("/docs");
  await page.locator("body").press("ControlOrMeta+k");
  const dialog = page.getByRole("dialog", { name: "Search Kolam" });
  await expect(dialog).toBeVisible();
  return dialog;
}

test.describe("US-SITE-16 See grouped results as I type", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("groups matches by kind, components first and then blocks", async ({ page }) => {
    const dialog = await openSearch(page);
    await dialog.getByRole("combobox").fill("date");
    const groups = dialog.getByRole("listbox").getByRole("group");
    await expect(groups.first()).toHaveAccessibleName("Components");
    const components = groups.first().getByRole("option");
    await expect(components.nth(0)).toContainText("Date picker");
    await expect(components.nth(1)).toContainText("Date range picker");
    await expect(groups.nth(1)).toHaveAccessibleName("Blocks");
    await expect(groups.nth(1).getByRole("option")).toContainText(["Customers table"]);
  });

  test("shows a letter icon, the title and the path of each result", async ({ page }) => {
    const dialog = await openSearch(page);
    await dialog.getByRole("combobox").fill("installation");
    const result = dialog.getByRole("group", { name: "Docs" }).getByRole("option").first();
    await expect(result).toHaveText(/^DInstallationDocs \/ Getting started/);
    await dialog.getByRole("combobox").fill("button");
    const component = dialog.getByRole("group", { name: "Components" }).getByRole("option").first();
    await expect(component).toHaveText(/^CButtonComponents/);
    await expect(dialog.getByText("Pro", { exact: true })).toHaveCount(0);
  });

  test("highlights the first result with ↵ and announces the count politely", async ({ page }) => {
    const dialog = await openSearch(page);
    await dialog.getByRole("combobox").fill("date");
    const first = dialog.getByRole("option").first();
    await expect(first).toHaveAttribute("aria-selected", "true");
    await expect(first).toContainText("↵");
    const count = await dialog.getByRole("option").count();
    await expect(dialog.getByRole("status")).toHaveText(`${count} results`);
  });

  test("updates within 100 ms of a keystroke, with at most five results per group", async ({
    page,
  }) => {
    const dialog = await openSearch(page);
    const field = dialog.getByRole("combobox");
    // Loads the index once, as the first query does.
    await field.fill("a");
    await expect(dialog.getByRole("option").first()).toBeVisible();
    const elapsed = await page.evaluate(async () => {
      const input = document.querySelector<HTMLInputElement>('[role="combobox"]');
      const list = document.querySelector('[role="listbox"]');
      if (!input || !list) return Number.POSITIVE_INFINITY;
      const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
      const start = performance.now();
      const changed = new Promise<number>((resolve) => {
        new MutationObserver(() => {
          if (list.textContent?.includes("Date picker")) resolve(performance.now() - start);
        }).observe(list, { childList: true, subtree: true, characterData: true });
      });
      setValue?.call(input, "date");
      input.dispatchEvent(new Event("input", { bubbles: true }));
      return changed;
    });
    expect(elapsed).toBeLessThan(100);
    await field.fill("a");
    for (const group of await dialog.getByRole("group").all()) {
      expect(await group.getByRole("option").count()).toBeLessThanOrEqual(5);
    }
  });
});
