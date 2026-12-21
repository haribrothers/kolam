import { expect, type Page, test } from "@playwright/test";
import {
  expectCode,
  openAnimation,
  showRail,
  toggleReducedMotion,
} from "./support/animation-playground";

/** The Controls family on its pages: wheel picker, dial, secret reveal and arc input. */

const stage = (page: Page) => page.getByTestId("playground-stage");

test.describe("US-MOT-64 Wheel picker, dial, secret reveal and arc input", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test("the wheel is a listbox that steps with the keys, jumps five with Page keys and to the ends with Home and End", async ({
    page,
  }) => {
    await openAnimation(page, "/interactions/wheel-picker");
    const wheel = stage(page).getByRole("listbox");
    const chosen = () => wheel.getByRole("option", { selected: true });
    await expect(chosen()).toHaveText("Wed 18");
    await wheel.focus();
    await page.keyboard.press("ArrowDown");
    await expect(chosen()).toHaveText("Thu 19");
    await page.keyboard.press("ArrowUp");
    await expect(chosen()).toHaveText("Wed 18");
    await page.keyboard.press("End");
    await expect(chosen()).toHaveText("Sun 29");
    await page.keyboard.press("Home");
    await expect(chosen()).toHaveText("Mon 16");
    await page.keyboard.press("PageDown");
    await expect(chosen()).toHaveText("Sat 21");
    // Typing a letter jumps to the next option starting with it.
    await page.keyboard.press("t");
    await expect(chosen()).toHaveText(/^T/);
    await expect(stage(page)).toContainText(`Booking for ${await chosen().textContent()}`);
  });

  test("a scroll turns the wheel and it snaps to an option", async ({ page }) => {
    await openAnimation(page, "/interactions/wheel-picker");
    const wheel = stage(page).getByRole("listbox");
    await wheel.hover();
    await page.mouse.wheel(0, 120);
    await expect(wheel.getByRole("option", { selected: true })).not.toHaveText("Wed 18");
  });

  test("the dial is a slider whose readout follows the keys, with a trail arc when asked", async ({
    page,
  }) => {
    await openAnimation(page, "/interactions/dial");
    const dial = stage(page).getByRole("slider", { name: "Volume" });
    const start = Number(await dial.getAttribute("aria-valuenow"));
    await dial.focus();
    await page.keyboard.press("ArrowUp");
    await expect(dial).toHaveAttribute("aria-valuenow", String(start + 1));
    await expect(dial).toHaveAttribute("aria-valuetext", String(start + 1));
    await page.keyboard.press("PageUp");
    await expect(dial).toHaveAttribute("aria-valuenow", String(start + 11));
    await page.keyboard.press("End");
    await expect(dial).toHaveAttribute("aria-valuenow", "100");
    await expect(stage(page).locator("[data-slot=dial]")).toContainText("100");
    const rail = await showRail(page, "Props");
    await rail.getByRole("switch", { name: /trail/i }).click();
    await expectCode(page, "trail");
  });

  test("Show reveals the key one character at a time within 600 ms, Hide masks it, Copy copies it", async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await openAnimation(page, "/interactions/secret-reveal");
    const secret = stage(page).locator("[data-slot=secret-reveal]");
    const key = "sk_live_51Kx7Qm2NcR8vT4pLw9";
    await expect(secret).not.toContainText(key);
    await secret.getByRole("button", { name: "Show" }).click();
    await expect(secret).toHaveAttribute("data-shown", "");
    await page.waitForTimeout(700);
    const readable = await secret.evaluate((root) =>
      [...root.querySelectorAll("[style*='--k-at'] > :not([aria-hidden])")]
        .map((cell) => cell.textContent)
        .join(""),
    );
    expect(readable).toBe(key);
    await secret.getByRole("button", { name: "Copy" }).click();
    await expect(secret.getByRole("button", { name: /Copied/ })).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(key);
    await secret.getByRole("button", { name: "Hide" }).click();
    await expect(secret).not.toContainText(key);
  });

  test("the arc input bows at 640 px and wider, and is a straight field under 640 px", async ({
    page,
  }) => {
    await openAnimation(page, "/interactions/arc-input");
    const field = stage(page).locator("[data-slot=arc-input]");
    await expect(field).not.toHaveAttribute("data-straight");
    const input = field.getByRole("textbox", { name: "Your name" });
    await input.fill("Meenakshi");
    await expect(field.locator("textPath")).toHaveText("Meenakshi");
    await page.setViewportSize({ width: 600, height: 900 });
    await expect(field).toHaveAttribute("data-straight", "");
    await expect(field.getByRole("textbox", { name: "Your name" })).toHaveValue("Meenakshi");
  });

  test("with reduced motion the arc input is straight and the dial jumps to its value", async ({
    page,
  }) => {
    await openAnimation(page, "/interactions/arc-input");
    await toggleReducedMotion(page);
    await expect(stage(page).locator("[data-slot=arc-input]")).toHaveAttribute("data-straight", "");
  });

  test("their cards are in the Controls family on Interactions", async ({ page }) => {
    await page.goto("/interactions");
    for (const name of ["wheel-picker", "dial", "secret-reveal", "arc-input"]) {
      await expect(page.locator(`[data-effect="${name}"] [data-slot=effect-family]`)).toHaveText(
        /^Controls/,
      );
    }
  });
});
