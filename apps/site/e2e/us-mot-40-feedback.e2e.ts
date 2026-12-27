import { expect, type Page, test } from "@playwright/test";
import { openAnimation, toggleReducedMotion } from "./support/animation-playground";
import { speedWhilePlaying } from "./support/speed";

/** Petal burst, hold to confirm and swipe actions on their pages. */

const stage = (page: Page) => page.getByTestId("playground-stage");

/** How far the hold's fill has grown, 0 to 1, from its scaleX. */
const filled = (page: Page) =>
  stage(page)
    .locator("[data-slot=hold-to-confirm]")
    .evaluate((fill) => new DOMMatrixReadOnly(getComputedStyle(fill).transform).a);

test.describe("US-MOT-40 Petal burst", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test("petals in the chart colours and accent burst from the point and fall away within 1.2 s, once", async ({
    page,
  }) => {
    await openAnimation(page, "/interactions/petal-burst");
    const burst = stage(page).locator("[data-slot=petal-burst]");
    const send = stage(page).getByRole("button", { name: "Send invites" });
    const petals = burst.locator("[data-petal]");
    await expect(send).toBeVisible();
    // The playground plays a burst of its own as it opens, so only what the click adds is counted.
    const flight = await burst.evaluate((root) => {
      const all = () => [...root.querySelectorAll<HTMLElement>("[data-petal]")];
      const before = new Set(all());
      root.querySelector("button")?.click();
      const added = all().filter((petal) => !before.has(petal));
      const times = added.flatMap((petal) =>
        petal
          .getAnimations()
          .map((animation) => Number(animation.effect?.getComputedTiming().endTime ?? 0)),
      );
      return {
        count: added.length,
        colours: [...new Set(added.map((petal) => petal.style.background))],
        longest: Math.max(...times),
      };
    });
    expect(flight.count).toBe(24);
    expect(flight.colours).toHaveLength(6);
    for (const colour of flight.colours) expect(colour).toMatch(/var\(--(chart-[1-5]|accent)\)/);
    expect(flight.longest).toBeLessThanOrEqual(1200);
    // Once: every petal is gone when its flight ends.
    await expect(petals).toHaveCount(0);
    await expect(burst.locator("[aria-hidden=true]").first()).toBeAttached();
    await expect(stage(page).locator("[aria-live=polite]")).toHaveText("Invites sent");
  });

  test("with reduced motion nothing moves", async ({ page }) => {
    await openAnimation(page, "/interactions/petal-burst");
    await toggleReducedMotion(page);
    await stage(page).getByRole("button", { name: "Send invites" }).click();
    await expect(stage(page).locator("[data-petal]")).toHaveCount(0);
  });
});

test.describe("US-MOT-40 Hold to confirm", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test("held 1.2 s with the pointer, a fill grows across and it confirms; let go early and it empties", async ({
    page,
  }) => {
    await openAnimation(page, "/interactions/hold-to-confirm");
    const button = stage(page).getByRole("button", { name: "Hold to archive" });
    const box = await button.boundingBox();
    if (!box) throw new Error("the button isn't on the page");
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    // Let go early: the fill grew part way, then empties, and nothing is confirmed.
    await page.mouse.down();
    await page.waitForTimeout(500);
    const part = await filled(page);
    expect(part).toBeGreaterThan(0.2);
    expect(part).toBeLessThan(0.8);
    await page.mouse.up();
    await expect.poll(() => filled(page)).toBeLessThan(0.01);
    await expect(stage(page).locator("[aria-live=polite]")).toHaveText("");
    // Held to the end: it confirms.
    await page.mouse.down();
    await expect(stage(page).locator("[aria-live=polite]")).toHaveText("Menu archived", {
      timeout: 2500,
    });
    await page.mouse.up();
  });

  test("Enter and Space hold it too, and a click alone never confirms", async ({ page }) => {
    await openAnimation(page, "/interactions/hold-to-confirm");
    const button = stage(page).getByRole("button", { name: "Hold to archive" });
    await button.click();
    await expect(stage(page).locator("[aria-live=polite]")).toHaveText("");
    await button.focus();
    await page.keyboard.down("Enter");
    await expect(stage(page).locator("[aria-live=polite]")).toHaveText("Menu archived", {
      timeout: 2500,
    });
    await page.keyboard.up("Enter");
    await page.waitForTimeout(2200);
    await page.keyboard.down(" ");
    await expect(stage(page).locator("[aria-live=polite]")).toHaveText("Menu archived (2)", {
      timeout: 2500,
    });
    await page.keyboard.up(" ");
  });

  test("a screen reader hears a button named Hold to archive, described Press and hold to confirm", async ({
    page,
  }) => {
    await openAnimation(page, "/interactions/hold-to-confirm");
    const button = stage(page).getByRole("button", { name: "Hold to archive", exact: true });
    await expect(button).toHaveAccessibleName("Hold to archive");
    await expect(button).toHaveAccessibleDescription("Press and hold to confirm.");
  });

  test("with reduced motion the fill still grows, since it shows progress", async ({ page }) => {
    await openAnimation(page, "/interactions/hold-to-confirm");
    await toggleReducedMotion(page);
    const fill = stage(page).locator("[data-slot=hold-to-confirm]");
    await expect(fill).toHaveAttribute("data-motion-essential", "");
    await stage(page).getByRole("button", { name: "Hold to archive" }).focus();
    await page.keyboard.down("Enter");
    await page.waitForTimeout(600);
    expect(await filled(page)).toBeGreaterThan(0.2);
    await page.keyboard.up("Enter");
  });
});

test.describe("US-MOT-40 Swipe actions", () => {
  test.use({ viewport: { width: 1440, height: 1000 }, hasTouch: true });

  /** Swipes the first row toward the start edge by `distance` px with a touch pointer. */
  async function swipe(page: Page, distance: number) {
    const row = stage(page).locator("[data-slot=swipe-actions-row]").first();
    const box = await row.boundingBox();
    if (!box) throw new Error("the row isn't on the page");
    const y = box.y + box.height / 2;
    const from = box.x + box.width - 20;
    await row.dispatchEvent("pointerdown", {
      pointerType: "touch",
      pointerId: 7,
      isPrimary: true,
      clientX: from,
      clientY: y,
      button: 0,
      buttons: 1,
    });
    for (let step = 1; step <= 8; step += 1) {
      await row.dispatchEvent("pointermove", {
        pointerType: "touch",
        pointerId: 7,
        isPrimary: true,
        clientX: from - (distance * step) / 8,
        clientY: y,
        buttons: 1,
      });
    }
    await row.dispatchEvent("pointerup", {
      pointerType: "touch",
      pointerId: 7,
      isPrimary: true,
      clientX: from - distance,
      clientY: y,
    });
  }

  test("swiped toward the start past 80 px on touch, the row shows its actions; a shorter swipe closes again", async ({
    page,
  }) => {
    await openAnimation(page, "/interactions/swipe-actions");
    const first = stage(page).locator("[data-slot=swipe-actions]").first();
    await swipe(page, 50);
    await expect(first).not.toHaveAttribute("data-open", "");
    await swipe(page, 140);
    await expect(first).toHaveAttribute("data-open", "");
    const archive = first.getByRole("button", { name: "Archive" });
    await expect(archive).toBeVisible();
    await archive.click();
    await expect(stage(page).locator("[aria-live=polite]").last()).toHaveText(
      "Archived Saffron Cafe",
    );
    await expect(first).not.toHaveAttribute("data-open", "");
  });

  test("the same actions are always in a More actions menu button, for keyboard and pointer", async ({
    page,
  }) => {
    await openAnimation(page, "/interactions/swipe-actions");
    const more = stage(page).getByRole("button", { name: "More actions for Peacock Pay" });
    await more.focus();
    await page.keyboard.press("Enter");
    const menu = page.getByRole("menu");
    await expect(menu.getByRole("menuitem")).toHaveText(["Archive", "Delete"]);
    await page.keyboard.press("ArrowDown");
    await page.getByRole("menuitem", { name: "Delete" }).press("Enter");
    await expect(stage(page).locator("[aria-live=polite]").last()).toHaveText(
      "Deleted Peacock Pay",
    );
    // Closed, the tray is out of the tab order and hidden from screen readers.
    const tray = stage(page).locator("[data-slot=swipe-actions] > [aria-hidden=true]").first();
    await expect(tray.getByRole("button", { includeHidden: true }).first()).toHaveAttribute(
      "tabindex",
      "-1",
    );
  });
});

test.describe("US-MOT-40 Petal burst speed", () => {
  test.describe.configure({ retries: 0 });
  test.use({ viewport: { width: 1280, height: 800 } });

  // Sent again each time the petals have fallen away, so a burst flies for the whole window.
  test("bursting, it keeps 50 fps for 5 s with no long task @perf", async ({ page }) => {
    await openAnimation(page, "/interactions/petal-burst");
    const burst = stage(page).locator("[data-slot=petal-burst]");
    await expect(burst.getByRole("button", { name: "Send invites" })).toBeVisible();
    const speed = await speedWhilePlaying(burst, { while: "[data-petal]", again: "button" });
    const description = `${speed.fps.toFixed(1)} fps, ${Math.round(speed.longest)} ms, over ${Math.round(speed.measured)} ms`;
    test.info().annotations.push({ type: "measured", description });
    expect.soft(speed.fps, "frames a second").toBeGreaterThanOrEqual(50);
    expect.soft(speed.longest, "the longest task, in ms").toBeLessThanOrEqual(50);
  });
});
