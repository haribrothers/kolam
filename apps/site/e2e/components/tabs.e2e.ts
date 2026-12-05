import { expect, type Page, test } from "@playwright/test";

const tablist = (page: Page, name: string) => page.getByRole("tablist", { name });

for (const primitives of ["base-ui", "radix"] as const) {
  test.describe(`US-CMP-16 Tabs (${primitives})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/preview/tabs?primitives=${primitives}`);
      await expect(page.locator("main[data-ready]")).toBeVisible();
    });

    test("Right, Left, Home and End move focus and the panel follows", async ({ page }) => {
      const tabs = tablist(page, "Project");
      // A panel that is leaving stays in the page, inert, for a moment; the open one is not inert.
      const panel = page
        .locator("[role=tabpanel]:not([inert])")
        .filter({ hasText: /^(Overview|Activity|Settings):/ });
      await tabs.getByRole("tab", { name: "Overview" }).focus();
      await page.keyboard.press("ArrowRight");
      await expect(tabs.getByRole("tab", { name: "Activity" })).toBeFocused();
      await expect(panel).toHaveText(/^Activity:/);
      await page.keyboard.press("End");
      await expect(tabs.getByRole("tab", { name: "Settings" })).toBeFocused();
      await expect(panel).toHaveText(/^Settings:/);
      await page.keyboard.press("Home");
      await expect(tabs.getByRole("tab", { name: "Overview" })).toBeFocused();
      await expect(panel).toHaveText(/^Overview:/);
      await page.keyboard.press("ArrowLeft");
      await expect(tabs.getByRole("tab", { name: "Settings" })).toBeFocused();
      await expect(panel).toHaveText(/^Settings:/);
    });

    test('skips the disabled "Audit" tab', async ({ page }) => {
      const tabs = tablist(page, "Project");
      await tabs.getByRole("tab", { name: "Settings" }).focus();
      await page.keyboard.press("ArrowRight");
      await expect(tabs.getByRole("tab", { name: "Overview" })).toBeFocused();
      await page.keyboard.press("ArrowLeft");
      await expect(tabs.getByRole("tab", { name: "Settings" })).toBeFocused();
      await page.keyboard.press("End");
      await expect(tabs.getByRole("tab", { name: "Settings" })).toBeFocused();
    });

    test("with manual activation, the panel changes only on Enter or Space", async ({ page }) => {
      const tabs = tablist(page, "Issues");
      const open = tabs.getByRole("tab", { name: "Open 12" });
      await open.focus();
      await page.keyboard.press("ArrowRight");
      await expect(tabs.getByRole("tab", { name: "Closed" })).toBeFocused();
      await expect(page.getByText("12 open issues")).toBeVisible();
      await page.keyboard.press("Enter");
      await expect(page.getByText("No closed issues yet")).toBeVisible();
      await page.keyboard.press("ArrowRight");
      await expect(tabs.getByRole("tab", { name: "Drafts 3" })).toBeFocused();
      await expect(page.getByText("No closed issues yet")).toBeVisible();
      await page.keyboard.press("Space");
      await expect(page.getByText("3 drafts")).toBeVisible();
    });

    test("is 38 px tall at md and 32 px at sm", async ({ page }) => {
      const height = (list: string, tab: string) =>
        tablist(page, list)
          .getByRole("tab", { name: tab })
          .evaluate((el) => el.getBoundingClientRect().height);
      expect(await height("Project", "Overview")).toBe(38);
      expect(await height("Issues", "Closed")).toBe(32);
    });

    test("underlines the selected tab and shows the keyboard focus ring", async ({ page }) => {
      const overview = tablist(page, "Project").getByRole("tab", { name: "Overview" });
      const underline = await overview.evaluate(
        (el) => getComputedStyle(el, "::after").backgroundColor,
      );
      expect(underline).not.toBe("rgba(0, 0, 0, 0)");
      await overview.focus();
      await page.keyboard.press("ArrowRight");
      const activity = tablist(page, "Project").getByRole("tab", { name: "Activity" });
      await expect
        .poll(() => activity.evaluate((el) => getComputedStyle(el).boxShadow))
        .not.toBe("none");
    });
  });

  test.describe(`US-CMP-16 Tabs on a phone (${primitives})`, () => {
    test.use({ viewport: { width: 375, height: 700 } });

    test("scrolls sideways with a fade at the cut edge", async ({ page }) => {
      await page.goto(`/preview/tabs?primitives=${primitives}`);
      await expect(page.locator("main[data-ready]")).toBeVisible();
      const list = tablist(page, "Team sections");
      const scroller = list.locator("xpath=..");
      const sizes = await scroller.evaluate((el) => [el.scrollWidth, el.clientWidth]);
      expect(sizes[0]).toBeGreaterThan(sizes[1] as number);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        375,
      );
      await expect(scroller).toHaveAttribute("data-fade-end", "");
      await expect(scroller).not.toHaveAttribute("data-fade-start", "");
      expect(await scroller.evaluate((el) => getComputedStyle(el).maskImage)).not.toBe("none");
      // Keyboard focus scrolls the list; at the far end the fade moves to the start edge.
      await list.getByRole("tab", { name: "Overview" }).focus();
      await page.keyboard.press("End");
      await expect(list.getByRole("tab", { name: "Settings" })).toBeFocused();
      await expect(list.getByRole("tab", { name: "Settings" })).toBeInViewport();
      await expect(scroller).toHaveAttribute("data-fade-start", "");
      await expect(scroller).not.toHaveAttribute("data-fade-end", "");
    });
  });
}
