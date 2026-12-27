import { expect, type Locator, type Page, test } from "@playwright/test";
import {
  expectCode,
  openAnimation,
  pickPreset,
  toggleReducedMotion,
} from "./support/animation-playground";

/** Slide to confirm on its page: the drag, the keys, the presets, the sling and reduced motion. */

const stage = (page: Page) => page.getByTestId("playground-stage");
const control = (page: Page) => stage(page).locator("[data-slot=slide-to-confirm]");
const handle = (page: Page, name = "Slide to pay") =>
  stage(page).getByRole("button", { name, exact: true });
const hint = "Press Enter to confirm, or hold Space. You can also drag the handle to the end.";

/** Drags the handle across `share` of its track with the mouse, and lets go. */
async function drag(page: Page, button: Locator, share: number, down = 0) {
  const box = await control(page).boundingBox();
  const start = await button.boundingBox();
  if (!box || !start) throw new Error("The control isn't on the page.");
  const x = start.x + start.width / 2;
  const y = start.y + start.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + (box.width - start.width) * share, y + down, { steps: 12 });
  await page.mouse.up();
}
const shift = (button: Locator) =>
  button.evaluate((element) => new DOMMatrix(getComputedStyle(element).transform).m41);

test.describe("US-MOT-61 Slide to confirm", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test("a drag past 85% lands at the end, shows the spinner while it runs and then the check with Paid", async ({
    page,
  }) => {
    await openAnimation(page, "/interactions/slide-to-confirm");
    await expect(handle(page)).toHaveAccessibleDescription(hint);
    await expectCode(page, "<SlideToConfirm");
    await drag(page, handle(page), 0.95);
    await expect(control(page)).toHaveAttribute("data-phase", "working");
    await expect(handle(page).locator("[data-slot=kolam-spinner]")).toBeVisible();
    await expect(stage(page).getByRole("status").filter({ hasText: "Working" })).toHaveCount(1);
    await expect(control(page)).toHaveAttribute("data-phase", "done");
    await expect(control(page).locator("[data-slot=kolam-check]")).toBeVisible();
    await expect(control(page)).toContainText("Paid");
    await expect(stage(page).getByRole("status").filter({ hasText: "Paid" })).toHaveCount(1);
  });

  test("let go before the threshold, it slides back and nothing runs", async ({ page }) => {
    await openAnimation(page, "/interactions/slide-to-confirm");
    await drag(page, handle(page), 0.5);
    await expect.poll(() => shift(handle(page))).toBeLessThan(1);
    await expect(control(page)).toHaveAttribute("data-phase", "idle");
  });

  test("Enter confirms at once; Space held for 600 ms carries it to the end; arrows step and Escape returns", async ({
    page,
  }) => {
    await openAnimation(page, "/interactions/slide-to-confirm");
    await handle(page).focus();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await expect.poll(() => shift(handle(page))).toBeGreaterThan(30);
    await page.keyboard.press("Escape");
    await expect.poll(() => shift(handle(page))).toBeLessThan(1);
    // Let go early: back it goes.
    await page.keyboard.down(" ");
    await page.waitForTimeout(250);
    await page.keyboard.up(" ");
    await expect.poll(() => shift(handle(page))).toBeLessThan(1);
    await expect(control(page)).toHaveAttribute("data-phase", "idle");
    await page.keyboard.down(" ");
    await expect(control(page)).toHaveAttribute("data-phase", "working");
    await page.keyboard.up(" ");
    await expect(control(page)).toHaveAttribute("data-phase", "done");
    await expect(control(page)).toHaveAttribute("data-phase", "idle", { timeout: 6000 });
    await handle(page).focus();
    await page.keyboard.press("Enter");
    await expect(control(page)).toHaveAttribute("data-phase", "working");
  });

  test("the presets change labels, colours, style and feel; Delete uses danger for the handle", async ({
    page,
  }) => {
    await openAnimation(page, "/interactions/slide-to-confirm");
    await pickPreset(page, "Delete");
    await expect(handle(page, "Slide to delete")).toHaveCSS(
      "background-color",
      await page.evaluate(() => {
        const probe = document.createElement("span");
        probe.style.backgroundColor = "var(--danger)";
        document.body.append(probe);
        const color = getComputedStyle(probe).backgroundColor;
        probe.remove();
        return color;
      }),
    );
    await expectCode(page, 'preset="delete"');
    await pickPreset(page, "Unlock");
    await expect(handle(page, "Slide to unlock")).toBeVisible();
    await pickPreset(page, "Check in");
    await expect(handle(page, "Slide to check in")).toBeVisible();
    await pickPreset(page, "Fling");
    await expect(control(page)).toHaveAttribute("data-style", "sling");
  });

  test("a sling pulled back past 56 px and let go springs forward, bursts pulli dots and confirms", async ({
    page,
  }) => {
    await openAnimation(page, "/interactions/slide-to-confirm");
    await pickPreset(page, "Send");
    const pad = handle(page, "Pull back to send");
    // Picking the preset can leave it under the site's header, out of the mouse's reach.
    await pad.evaluate((element) =>
      element.scrollIntoView({ block: "center", behavior: "instant" }),
    );
    const box = await pad.boundingBox();
    if (!box) throw new Error("No pad.");
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    // A short pull isn't armed: it springs back and sends nothing.
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y + 30, { steps: 6 });
    await page.mouse.up();
    await expect(control(page)).toHaveAttribute("data-phase", "idle");
    await expect
      .poll(async () => Math.abs(((await pad.boundingBox())?.y ?? 0) - box.y))
      .toBeLessThan(1);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y + 100, { steps: 10 });
    await expect(control(page)).toContainText("Let go");
    await page.mouse.up();
    await expect(control(page).locator("span.rounded-full")).not.toHaveCount(0);
    await expect(control(page)).toHaveAttribute("data-phase", "working");
    await expect(control(page)).toHaveAttribute("data-phase", "done");
    await expect(control(page)).toContainText("Sent");
  });

  test("with reduced motion the handle jumps to the end and the check shows drawn", async ({
    page,
  }) => {
    await openAnimation(page, "/interactions/slide-to-confirm");
    await toggleReducedMotion(page);
    await handle(page).focus();
    await page.keyboard.press("Enter");
    const end = await control(page).evaluate((element) => element.clientWidth - 8 - 52);
    expect(Math.round(await shift(handle(page)))).toBe(end);
    await expect(handle(page).locator("[data-slot=kolam-spinner]")).toHaveAttribute(
      "data-slow",
      "",
    );
    await expect(control(page).locator("[data-slot=kolam-check]")).toHaveAttribute(
      "data-still",
      "",
    );
  });

  test("its card is in the Feedback family on Interactions", async ({ page }) => {
    await page.goto("/interactions");
    const card = page.locator('[data-effect="slide-to-confirm"]');
    await expect(card.locator("[data-slot=effect-family]")).toHaveText("Feedback");
  });
});
