import { expect, type Page, test } from "@playwright/test";

const panelWidth = (page: Page) =>
  page
    .locator("main [data-slot=sidebar-panel]")
    .evaluate((el) => Math.round(el.getBoundingClientRect().width));

const sidebarState = (page: Page) =>
  page.locator("main [data-slot=sidebar]").getAttribute("data-state");

/** The colour a token resolves to on this page, for comparing with computed styles. */
const tokenColour = (page: Page, token: string) =>
  page.evaluate((name) => {
    const probe = document.createElement("div");
    probe.style.backgroundColor = `var(${name})`;
    document.body.append(probe);
    const colour = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return colour;
  }, token);

for (const primitives of ["base-ui", "radix"] as const) {
  test.describe(`US-CMP-18 Sidebar (${primitives})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/preview/sidebar?primitives=${primitives}`);
      await expect(page.locator("main[data-ready]")).toBeVisible();
    });

    test('is 240 px wide expanded, with "Workspace", "Reports" and "Settings"', async ({
      page,
    }) => {
      expect(await panelWidth(page)).toBe(240);
      const nav = page.getByRole("navigation", { name: "Main" });
      await expect(nav.getByText("Workspace", { exact: true })).toBeVisible();
      await expect(nav.getByRole("button", { name: "Reports" })).toBeVisible();
      await expect(nav.getByText("Settings", { exact: true }).first()).toBeVisible();
      await expect(nav.getByRole("link", { name: "Inbox 4" })).toBeVisible();
    });

    test("Cmd/Ctrl + B collapses it to 56 px icons and expands it back", async ({ page }) => {
      await page.getByRole("link", { name: "Home" }).focus();
      await page.keyboard.press("ControlOrMeta+b");
      await expect.poll(() => panelWidth(page)).toBe(56);
      expect(await sidebarState(page)).toBe("collapsed");
      await expect(page.getByRole("link", { name: "Home" })).toBeFocused();
      await expect(page.getByText("Workspace", { exact: true })).toBeHidden();
      await page.keyboard.press("ControlOrMeta+b");
      await expect.poll(() => panelWidth(page)).toBe(240);
    });

    test("leaves Cmd/Ctrl + B to a focused text field", async ({ page }) => {
      await page.getByRole("textbox", { name: "Note" }).focus();
      await page.keyboard.press("ControlOrMeta+b");
      await page.waitForTimeout(300);
      expect(await sidebarState(page)).toBe("expanded");
      expect(await panelWidth(page)).toBe(240);
    });

    test('shows the name ("Inbox") in a tooltip on hover and focus when collapsed', async ({
      page,
    }) => {
      await page.getByRole("button", { name: "Toggle sidebar" }).click();
      await expect.poll(() => panelWidth(page)).toBe(56);
      const tooltip = page.locator("[data-slot=tooltip]");
      // Collapsed, the count hides, so the link is named by its label alone.
      await page.getByRole("link", { name: "Inbox", exact: true }).hover();
      await expect(tooltip).toBeVisible();
      await expect(tooltip).toHaveText("Inbox");
      // Several moves, so the pointer clearly leaves the way to the tooltip as well.
      await page.mouse.move(600, 600, { steps: 5 });
      await page.mouse.move(620, 620, { steps: 2 });
      await expect(tooltip).toBeHidden();
      await page.getByRole("link", { name: "Home" }).focus();
      await page.keyboard.press("Tab");
      await expect(page.getByRole("link", { name: "Inbox", exact: true })).toBeFocused();
      await expect(tooltip).toBeVisible();
      await expect(tooltip).toHaveText("Inbox");
      // Beside the sidebar, not over it.
      const box = await tooltip.boundingBox();
      expect(box?.x ?? 0).toBeGreaterThan(56);
    });

    test('marks the current page with aria-current="page" and the nav-active fill', async ({
      page,
    }) => {
      const inbox = page.getByRole("link", { name: "Inbox 4" });
      await expect(inbox).toHaveAttribute("aria-current", "page");
      const fill = await tokenColour(page, "--nav-active");
      expect(await inbox.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(fill);
      await page.getByRole("link", { name: "Home" }).click();
      await expect(page.getByRole("link", { name: "Home" })).toHaveAttribute(
        "aria-current",
        "page",
      );
      await expect(inbox).not.toHaveAttribute("aria-current");
    });

    test("collapses and expands a group with Enter on its trigger", async ({ page }) => {
      const trigger = page.getByRole("button", { name: "Reports" });
      await trigger.focus();
      await page.keyboard.press("Enter");
      await expect(trigger).toHaveAttribute("aria-expanded", "false");
      await expect(page.getByRole("link", { name: "Dashboards" })).toBeHidden();
      await page.keyboard.press("Enter");
      // The open sheet hides the rest of the page from the accessibility tree.
      await expect(page.locator("[data-slot=sidebar-trigger]")).toHaveAttribute(
        "aria-expanded",
        "true",
      );
      await expect(page.getByRole("link", { name: "Dashboards" })).toBeVisible();
    });

    test("stays collapsed after the page reloads", async ({ page, context }) => {
      await page.keyboard.press("ControlOrMeta+b");
      await expect.poll(() => panelWidth(page)).toBe(56);
      const cookies = await context.cookies();
      expect(cookies.find((c) => c.name === "kolam-sidebar-state")?.value).toBe("collapsed");
      await page.reload();
      await expect(page.locator("main[data-ready]")).toBeVisible();
      await expect.poll(() => sidebarState(page)).toBe("collapsed");
      await expect.poll(() => panelWidth(page)).toBe(56);
      await page.keyboard.press("ControlOrMeta+b");
      await page.reload();
      await expect(page.locator("main[data-ready]")).toBeVisible();
      await expect.poll(() => panelWidth(page)).toBe(240);
    });
  });

  test.describe(`US-CMP-18 Sidebar on a phone (${primitives})`, () => {
    test.use({ viewport: { width: 375, height: 700 }, hasTouch: true });

    test("opens as a sheet from the left under 640 px", async ({ page }) => {
      await page.goto(`/preview/sidebar?primitives=${primitives}`);
      await expect(page.locator("main[data-ready]")).toBeVisible();
      await expect(page.locator("main [data-slot=sidebar]")).toBeHidden();
      const trigger = page.getByRole("button", { name: "Toggle sidebar" });
      await trigger.click();
      const sheet = page.getByRole("dialog", { name: "Navigation" });
      await expect(sheet).toBeVisible();
      // The open sheet hides the rest of the page from the accessibility tree.
      await expect(page.locator("[data-slot=sidebar-trigger]")).toHaveAttribute(
        "aria-expanded",
        "true",
      );
      // Measured once the sheet has slid fully in.
      await expect.poll(async () => Math.round((await sheet.boundingBox())?.x ?? -1)).toBe(0);
      const box = await sheet.boundingBox();
      expect(Math.round(box?.height ?? 0)).toBe(700);
      expect(Math.round(box?.width ?? 0)).toBe(240);
      await expect(sheet.getByRole("link", { name: "Inbox 4" })).toHaveAttribute(
        "aria-current",
        "page",
      );
      await sheet.getByRole("link", { name: "Members" }).click();
      await expect(sheet).toBeHidden();
      await expect(page.getByRole("heading", { name: "Members" })).toBeVisible();
    });

    test("closes the sheet with Esc", async ({ page }) => {
      await page.goto(`/preview/sidebar?primitives=${primitives}`);
      await expect(page.locator("main[data-ready]")).toBeVisible();
      await page.getByRole("button", { name: "Toggle sidebar" }).click();
      await expect(page.getByRole("dialog", { name: "Navigation" })).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog", { name: "Navigation" })).toBeHidden();
    });
  });
}
