import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { openPlayground, previewShows } from "./support/playground";
import { measureTouchTargets } from "./support/touch-targets";

// Axe over the playground in light and dark, at desktop and phone widths: the starter running,
// the console open, the editor on a phone, the add-component search and the reset dialog.

/** Nothing still fading or sliding: axe reads colours as they end up. */
async function settled(page: Page) {
  await page.waitForFunction(() =>
    document.getAnimations().every((animation) => animation.playState !== "running"),
  );
}

/**
 * Axe over the page, or over one open popup. A listbox or menu popup is checked on its own: while
 * one is open the shared popups place it outside the landmarks and hide the page behind it.
 */
async function axe(page: Page, popup?: string) {
  await settled(page);
  const builder = new AxeBuilder({ page });
  if (popup) builder.include(popup);
  return (await builder.analyze()).violations;
}

for (const scheme of ["light", "dark"] as const) {
  test.describe(`playground · ${scheme} · 1440 px`, () => {
    test.use({ viewport: { width: 1440, height: 900 }, colorScheme: scheme });

    test("has no axe violations with the starter, the console, the search and the dialog", async ({
      page,
    }) => {
      await openPlayground(page);
      await previewShows(page, "Join the waitlist");
      expect(await axe(page)).toEqual([]);

      await page.getByTestId("console-toggle").click();
      expect(await axe(page)).toEqual([]);

      await page.getByRole("button", { name: "+ Add component" }).click();
      await expect(page.getByRole("listbox")).toBeVisible();
      expect(await axe(page, "[role=listbox]")).toEqual([]);
      await page.keyboard.press("Escape");

      await page.getByRole("banner").getByRole("button", { name: "Reset" }).click();
      await expect(page.getByRole("alertdialog")).toBeVisible();
      expect(await axe(page)).toEqual([]);
    });
  });

  test.describe(`playground · ${scheme} · 390 px`, () => {
    test.use({ viewport: { width: 390, height: 844 }, colorScheme: scheme });

    test("has no axe violations with the preview, the code and the menu", async ({ page }) => {
      await openPlayground(page);
      await previewShows(page, "Join the waitlist");
      expect(await axe(page)).toEqual([]);

      await page.getByRole("button", { name: "Code" }).click();
      expect(await axe(page)).toEqual([]);

      await page.getByRole("button", { name: "More" }).click();
      await expect(page.getByRole("menu")).toBeVisible();
      expect(await axe(page, "[role=menu]")).toEqual([]);
    });
  });
}

/** Animations moving something (a fade is allowed under reduced motion). */
async function movement(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const moving = /^(transform|translate|scale|rotate|offset-|all$)/;
    return document
      .getAnimations()
      .filter((animation) => animation.playState === "running")
      .flatMap((animation) => {
        const properties =
          "transitionProperty" in animation
            ? [String((animation as CSSTransition).transitionProperty)]
            : ((animation.effect as KeyframeEffect | null)?.getKeyframes() ?? []).flatMap((frame) =>
                Object.keys(frame),
              );
        return properties.filter((property) => moving.test(property));
      });
  });
}

test("the playground holds still under reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openPlayground(page);
  await previewShows(page, "Join the waitlist");
  expect(await movement(page)).toEqual([]);
  await page.getByRole("banner").getByRole("button", { name: "Reset" }).click();
  await expect(page.getByRole("alertdialog")).toBeVisible();
  expect(await movement(page)).toEqual([]);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "+ Add component" }).click();
  await expect(page.getByRole("listbox")).toBeVisible();
  expect(await movement(page)).toEqual([]);
});

test.describe("playground touch targets", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("has 44 × 44 px touch targets at 390 px under a coarse pointer", async ({ page }) => {
    await openPlayground(page);
    await previewShows(page, "Join the waitlist");
    const report = (small: Awaited<ReturnType<typeof measureTouchTargets>>) =>
      small.map((t) => `${t.target}: ${t.width} × ${t.height}`).join("\n");
    const small = await measureTouchTargets(page, "site");
    expect(small, report(small)).toEqual([]);

    await page.getByRole("button", { name: "Code" }).click();
    const withCode = await measureTouchTargets(page, "site");
    expect(withCode, report(withCode)).toEqual([]);
  });
});
