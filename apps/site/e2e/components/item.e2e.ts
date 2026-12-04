import { expect, test } from "@playwright/test";

for (const primitives of ["base-ui", "radix"] as const) {
  test.describe(`US-CMP-22 Item (${primitives})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/preview/item?primitives=${primitives}`);
      await expect(page.locator("main[data-ready]")).toBeVisible();
    });

    test("makes a link row one Tab stop and its Edit button the next one", async ({ page }) => {
      const row = page.getByRole("link", { name: /INV-1042 · Saffron Cafe/ });
      const edit = page.getByRole("button", { name: "Edit INV-1042" });
      await row.focus();
      await expect(row).toBeFocused();
      await page.keyboard.press("Tab");
      await expect(edit).toBeFocused();
      await page.keyboard.press("Tab");
      await expect(page.getByRole("link", { name: /INV-1041 · Nila Studios/ })).toBeFocused();
    });

    test("shows the focus ring around the whole row on keyboard focus", async ({ page }) => {
      const edit = page.getByRole("button", { name: "Edit INV-1042" });
      await edit.focus();
      await page.keyboard.press("Shift+Tab");
      const row = page.getByRole("link", { name: /INV-1042 · Saffron Cafe/ });
      await expect(row).toBeFocused();
      const [ring, rowWidth, itemWidth] = await row.evaluate((el) => [
        getComputedStyle(el, "::after").boxShadow,
        getComputedStyle(el, "::after").width,
        `${(el.closest("[data-slot=item]") as HTMLElement).clientWidth}px`,
      ]);
      expect(ring).not.toBe("none");
      expect(rowWidth).toBe(itemWidth);
    });

    test("follows the row's link from an empty part of the row", async ({ page }) => {
      const item = page.locator("[data-slot=item]", {
        has: page.getByRole("link", { name: /INV-1042/ }),
      });
      const edit = await page.getByRole("button", { name: "Edit INV-1042" }).boundingBox();
      if (!edit) throw new Error("no Edit button");
      // Left of the Edit button, past the text: the row's link still takes the click.
      await page.mouse.click(edit.x - 24, edit.y + edit.height / 2);
      await expect(page).toHaveURL(/#inv-1042$/);
      await expect(item).toBeVisible();
    });

    test("runs the inner action without following the link", async ({ page }) => {
      await page.getByRole("button", { name: "Edit INV-1042" }).click();
      await expect(page).not.toHaveURL(/#inv-1042$/);
    });

    test("is 48 px tall at sm and 60 px at md, inside a list", async ({ page }) => {
      const members = page.getByRole("list", { name: "Members" });
      const owners = page.getByRole("list", { name: "Choose an owner" });
      await expect(members.getByRole("listitem")).toHaveCount(3);
      const height = (el: { evaluate: (f: (e: Element) => number) => Promise<number> }) =>
        el.evaluate((e) => e.getBoundingClientRect().height);
      expect(await height(members.getByRole("listitem").first())).toBe(48);
      expect(await height(owners.getByRole("listitem").first())).toBe(60);
    });

    test("marks the chosen row with a check and 'selected'", async ({ page }) => {
      const owners = page.getByRole("list", { name: "Choose an owner" });
      await expect(owners.getByRole("button", { name: /Asha Kumar.*, selected/ })).toBeVisible();
      await owners.getByRole("button", { name: /Ravi Shankar/ }).click();
      await expect(owners.getByRole("button", { name: /Ravi Shankar.*, selected/ })).toBeVisible();
      await expect(owners.getByRole("button", { name: /Asha Kumar.*, selected/ })).toHaveCount(0);
    });
  });
}
