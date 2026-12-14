import { expect, test } from "@playwright/test";

test.describe("US-SITE-09 homepage on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("shows only the logo, a search button and a menu button in the header", async ({ page }) => {
    await page.goto("/");
    const header = page.getByRole("banner");
    await expect(header.getByRole("link", { name: "kolam", exact: true })).toBeVisible();
    await expect(header.getByRole("button", { name: "Search", exact: true })).toBeVisible();
    await expect(header.getByRole("button", { name: "Open menu" })).toBeVisible();
    await expect(header.getByRole("navigation", { name: "Main" })).toBeHidden();
    const visible = await header
      .locator("a:visible, button:visible")
      .evaluateAll((els) => els.length);
    expect(visible).toBe(3);
  });

  test("puts Get started and Components side by side across the column, the command below", async ({
    page,
  }) => {
    await page.goto("/");
    const hero = page.locator("section[aria-labelledby=home-title]");
    const start = await hero.getByRole("link", { name: "Get started" }).boundingBox();
    const components = await hero
      .getByRole("link", { name: "Components", exact: true })
      .boundingBox();
    const box = await hero.locator("[data-slot=install-command]").boundingBox();
    const heading = await page.getByRole("heading", { level: 1 }).boundingBox();
    expect(start && components && box && heading).toBeTruthy();
    expect(start?.y).toBe(components?.y);
    expect(Math.round(start?.width ?? 0)).toBe(Math.round(components?.width ?? 1));
    const columnStart = heading?.x ?? 0;
    expect(Math.round(start?.x ?? 0)).toBe(Math.round(columnStart));
    const right = (components?.x ?? 0) + (components?.width ?? 0);
    expect(Math.round(box?.x ?? 0)).toBe(Math.round(columnStart));
    expect(Math.round((box?.x ?? 0) + (box?.width ?? 0))).toBe(Math.round(right));
    await expect(hero.locator("[data-slot=install-command]").getByRole("button")).toHaveText(
      "Copy",
    );
  });

  test("stacks every tile and card in one column in the desktop order, each at the column width", async ({
    page,
  }) => {
    await page.goto("/system/home-preview");
    for (const selector of [
      "[data-slot=bento-tile], [data-slot=statement-tile]",
      "[data-slot=why-cell]",
    ]) {
      const boxes = await page.locator(selector).evaluateAll((els) =>
        els.map((el) => {
          const rect = el.getBoundingClientRect();
          return { x: Math.round(rect.x), y: rect.y, width: Math.round(rect.width) };
        }),
      );
      expect(boxes.length, selector).toBeGreaterThanOrEqual(4);
      expect(new Set(boxes.map((b) => b.x)).size, selector).toBe(1);
      expect(new Set(boxes.map((b) => b.width)).size, selector).toBe(1);
      expect(boxes.map((b) => b.y)).toEqual([...boxes.map((b) => b.y)].sort((a, b) => a - b));
    }
    const order = await page
      .locator("[data-slot=bento-tile]")
      .evaluateAll((els) => els.map((el) => el.getAttribute("data-tile")));
    expect(order).toEqual(["table", "palette", "date", "chart", "form", "chat"]);
  });

  for (const width of [320, 360, 390, 480, 767]) {
    test(`scrolls nothing sideways at ${width} px except the blocks rows`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      for (const path of ["/", "/system/home-preview"]) {
        await page.goto(path);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        );
        expect(overflow, path).toBeLessThanOrEqual(0);
      }
    });
  }

  test("opens the docs search full screen from the search button", async ({ page }) => {
    await page.goto("/");
    const open = page.getByRole("banner").getByRole("button", { name: "Search", exact: true });
    // The button answers once the page has hydrated.
    await expect(async () => {
      await open.click();
      await expect(page.getByRole("dialog", { name: "Search Kolam" })).toBeVisible({
        timeout: 1_000,
      });
    }).toPass();
    const dialog = page.getByRole("dialog", { name: "Search Kolam" });
    await expect(dialog.getByRole("combobox", { name: "Search Kolam" })).toBeFocused();
    // Once the opening scale has settled, the dialog covers the whole screen.
    await expect
      .poll(async () => {
        const box = await dialog.boundingBox();
        return [box?.x, box?.y, box?.width, box?.height].map((n) => Math.round(n ?? -1));
      })
      .toEqual([0, 0, 390, 844]);
  });
});
