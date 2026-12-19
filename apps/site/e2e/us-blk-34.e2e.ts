import { expect, type Locator, type Page, test } from "@playwright/test";
import { contrastOf, gridOf, openBlock } from "./support/block-preview";

const html = (page: Page) => page.locator("html");
const card = (block: Locator, name: string) =>
  block.locator("label", { has: block.page().getByRole("radio", { name, exact: true }) });
const accentIds = ["vermilion", "teal", "indigo", "amber", "kumkum", "ink"];

test.describe("US-BLK-34 Theme and accent settings", () => {
  test("switches the page at once, follows the system, and comes back after a reload", async ({
    page,
  }) => {
    const block = await openBlock(page, "settings-01");
    await page.evaluate(() => Object.assign(window, { same: true }));
    await card(block, "Dark").click();
    await expect(html(page)).toHaveAttribute("data-mode", "dark");
    const ring = await card(block, "Dark").evaluate((el) => getComputedStyle(el).boxShadow);
    expect(ring).toContain("0px 0px 0px 1.5px");
    await block.getByRole("radio", { name: "Teal" }).click();
    expect(
      await page.evaluate(() => ({
        same: "same" in window,
        mode: localStorage.getItem("kolam-mode"),
        accent: localStorage.getItem("kolam-settings-01-accent"),
      })),
    ).toEqual({ same: true, mode: "dark", accent: "teal" });

    await page.reload();
    await expect(page.locator("main[data-ready]")).toBeVisible();
    await expect(html(page)).toHaveAttribute("data-mode", "dark");
    await expect(html(page)).toHaveAttribute("data-accent", "teal");
    await expect(block.getByRole("radio", { name: "Dark" })).toBeChecked();
    await expect(block.getByRole("radio", { name: "Teal" })).toBeChecked();

    await card(block, "Match system").click();
    await expect(html(page)).toHaveAttribute("data-mode", "light");
    await page.emulateMedia({ colorScheme: "dark" });
    await expect(html(page)).toHaveAttribute("data-mode", "dark", { timeout: 1000 });
    await page.emulateMedia({ colorScheme: "light" });
    await expect(html(page)).toHaveAttribute("data-mode", "light", { timeout: 1000 });
  });

  test("has an accent text and a primary action that read on every ground, in both modes", async ({
    page,
  }) => {
    const block = await openBlock(page, "settings-01");
    // A line of accent text on each ground, and text on the primary colour, as an app has them.
    await block.evaluate((el) => {
      const pairs = [
        ["--accent-text", "--background"],
        ["--accent-text", "--background-sunken"],
        ["--accent-text", "--surface"],
        ["--accent-text", "--accent-subtle"],
        ["--primary-foreground", "--primary"],
        ["--primary-foreground", "--primary-hover"],
      ];
      for (const [text, ground] of pairs) {
        const probe = document.createElement("p");
        probe.dataset.probe = `${text} on ${ground}`;
        probe.style.cssText = `color:var(${text});background:var(${ground})`;
        probe.textContent = "Sample";
        el.append(probe);
      }
    });
    const probes = block.locator("[data-probe]");
    for (const mode of ["light", "dark"]) {
      for (const accent of accentIds) {
        await html(page).evaluate(
          (el, [id, picked]) => {
            el.setAttribute("data-mode", picked as string);
            el.setAttribute("data-accent", id as string);
          },
          [accent, mode],
        );
        await expect(page.locator("main")).toHaveAttribute("data-mode", mode);
        for (const probe of await probes.all()) {
          const name = await probe.getAttribute("data-probe");
          expect(await contrastOf(probe), `${accent}, ${mode}: ${name}`).toBeGreaterThanOrEqual(
            4.5,
          );
        }
      }
    }
  });

  test("gives primary actions and highlights the picked accent", async ({ page }) => {
    const block = await openBlock(page, "settings-01");
    const read = () =>
      page.locator("main").evaluate((el) => {
        const style = getComputedStyle(el);
        return ["--primary", "--accent", "--ring"].map((name) => style.getPropertyValue(name));
      });
    const before = await read();
    await block.getByRole("radio", { name: "Indigo" }).click();
    const after = await read();
    expect(new Set(after).size).toBe(1);
    expect(after).not.toEqual(before);
  });

  test("keeps its sidebar in a sheet on a phone, and nothing runs over the edge", async ({
    page,
  }) => {
    const block = await openBlock(page, "settings-01", { width: 390 });
    await block.getByRole("button", { name: "Open navigation" }).click();
    const sheet = page.getByRole("dialog");
    await expect(sheet.getByRole("link", { name: "Back to Lumen" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(sheet).toBeHidden();
    const themes = block.getByRole("radiogroup", { name: "Theme" }).locator("label");
    expect(await gridOf(themes)).toEqual({ columns: 3, rows: 1 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  });

  test("applies its choices for the session in the gallery's sandbox, with nothing in the console", async ({
    page,
  }) => {
    const problems: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") problems.push(message.text());
    });
    page.on("pageerror", (error) => problems.push(String(error)));
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/blocks/dashboard-shells");
    const frame = page.locator('[data-block="settings-01"]');
    await frame.scrollIntoViewIfNeeded();
    const inside = frame.frameLocator("iframe");
    const block = inside.locator("[data-slot=settings-01]");
    await expect(inside.locator("main[data-ready]")).toBeVisible();
    await block.locator("label", { hasText: "Dark" }).click();
    await expect(inside.locator("html")).toHaveAttribute("data-mode", "dark");
    await expect(inside.locator("main")).toHaveCSS("color-scheme", "dark");
    await block.getByRole("radio", { name: "Kumkum" }).click();
    await expect(inside.locator("html")).toHaveAttribute("data-accent", "kumkum");
    await block.locator("label", { hasText: "Compact" }).click();
    await expect(inside.locator("html")).toHaveAttribute("data-density", "compact");
    await block.getByRole("switch", { name: "Reduce motion" }).click();
    await expect(inside.locator("html")).toHaveAttribute("data-reduced-motion", "always");
    expect(problems).toEqual([]);
  });
});
