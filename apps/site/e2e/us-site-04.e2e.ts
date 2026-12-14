import { expect, type Page, test } from "@playwright/test";
import { hydrated, setTabHidden, styleOf } from "./support/home-motion";

// The band is held back until phase 5, so its behaviour is tested on the staging-only preview of
// the homepage with every phase shipped.
const preview = "/system/home-preview";
const band = (page: Page) => page.locator("[data-slot=studio-band]");
const studio = (page: Page) => band(page).locator("[data-slot=studio-window]");
const sheet = (page: Page) => studio(page).locator("[data-slot=studio-sheet]");
const radius = (page: Page) => studio(page).locator("[data-slot=studio-radius]");

test.describe("US-SITE-04 Studio band", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("hides the whole band until phase 5 ships", async ({ page }) => {
    await page.goto("/");
    await expect(band(page)).toHaveCount(0);
    await expect(page.getByText("Design your theme.")).toHaveCount(0);
  });

  test("shows the copy, the buttons and the Studio window beside them", async ({ page }) => {
    await page.goto(preview);
    await expect(band(page)).toContainText("Kolam Studio");
    await expect(band(page).getByRole("heading", { level: 2 })).toHaveText(
      "Design your theme. Export it anywhere.",
    );
    await expect(band(page)).toContainText(
      "Change it once and every screen follows. Pick colours, corners and type, see every piece update, then take the theme to your app as one command.",
    );
    await expect(band(page).getByRole("link", { name: "Open Studio" })).toHaveAttribute(
      "href",
      "/studio",
    );
    await expect(band(page).getByRole("link", { name: "See Pro" })).toHaveAttribute(
      "href",
      "/pricing",
    );
    const heading = await band(page).getByRole("heading", { level: 2 }).boundingBox();
    const window = await studio(page).boundingBox();
    expect(window?.x ?? 0).toBeGreaterThan((heading?.x ?? 0) + (heading?.width ?? 0));
  });

  test("draws the window as a picture: toolbar, five swatches, the radius rail, the font and the preview", async ({
    page,
  }) => {
    await page.goto(preview);
    await expect(studio(page)).toHaveAttribute("aria-hidden", "true");
    await expect(studio(page)).toHaveAttribute("inert", "");
    await expect(studio(page)).toContainText("Kolam Studio");
    await expect(studio(page)).toContainText("Export");
    await expect(studio(page).locator("[data-target^=swatch-]")).toHaveCount(5);
    const thumb = radius(page).locator("[role=slider], input[type=range]").first();
    await expect(thumb).toHaveAttribute("min", "0");
    await expect(thumb).toHaveAttribute("max", "24");
    await expect(studio(page)).toContainText("Geist");
    await expect(studio(page)).toContainText("Invite your team");
    await expect(studio(page)).toContainText("Revenue");
  });

  test("picks an accent, drags the radius to 16, exports and copies the command", async ({
    page,
  }) => {
    await page.goto(preview);
    await hydrated(page);
    await studio(page).scrollIntoViewIfNeeded();
    await expect(radius(page)).toContainText("8px", { timeout: 4_000 });
    await expect(sheet(page)).not.toHaveAttribute("data-open", "");
    await expect(radius(page)).toContainText("16px", { timeout: 8_000 });
    await expect(sheet(page)).toHaveAttribute("data-open", "", { timeout: 6_000 });
    await expect(sheet(page)).toContainText("Add it to your app");
    await expect(sheet(page)).toContainText("npx kolamui theme add peacock");
    await expect(sheet(page)).toContainText("Copied", { timeout: 6_000 });
  });

  test("recolours only the window, not the rest of the page", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(preview);
    await hydrated(page);
    const send = studio(page).getByRole("button", { name: "Send invite", includeHidden: true });
    const inside = await styleOf(send, "background-color");
    const pageAccent = await page.evaluate(() => {
      const probe = document.createElement("span");
      probe.style.backgroundColor = "var(--accent)";
      document.body.append(probe);
      const colour = getComputedStyle(probe).backgroundColor;
      probe.remove();
      return colour;
    });
    expect(inside).not.toBe(pageAccent);
  });

  test("pauses the loop off screen or with the tab hidden", async ({ page }) => {
    await page.goto(preview);
    await hydrated(page);
    await studio(page).scrollIntoViewIfNeeded();
    await expect(radius(page)).toContainText("8px", { timeout: 4_000 });
    await setTabHidden(page, true);
    const text = await radius(page).textContent();
    await page.waitForTimeout(4_000);
    expect(await radius(page).textContent()).toBe(text);
    await setTabHidden(page, false);
  });

  test("shows the finished state still with reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(preview);
    await hydrated(page);
    await studio(page).scrollIntoViewIfNeeded();
    await expect(radius(page)).toContainText("16px");
    await expect(sheet(page)).toHaveAttribute("data-open", "");
    await expect(sheet(page)).toContainText("Copied");
    await expect(studio(page).locator("[data-target=swatch-1]")).toHaveAttribute("data-on", "");
    await page.waitForTimeout(2_000);
    await expect(radius(page)).toContainText("16px");
  });

  test("shows the panel alone, 372 px tall, on a phone", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(preview);
    expect((await studio(page).boundingBox())?.height).toBeCloseTo(372, 0);
    await expect(studio(page)).toContainText("Radius");
    const copy = await band(page).getByRole("link", { name: "Open Studio" }).boundingBox();
    expect((await studio(page).boundingBox())?.y ?? 0).toBeGreaterThan(copy?.y ?? 0);
  });
});
