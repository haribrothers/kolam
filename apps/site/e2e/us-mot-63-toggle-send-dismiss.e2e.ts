import { expect, type Page, test } from "@playwright/test";
import {
  expectCode,
  openAnimation,
  showRail,
  toggleReducedMotion,
} from "./support/animation-playground";

/** Icon toggle, send flight and dismiss effect, on their pages. */

const stage = (page: Page) => page.getByTestId("playground-stage");

/** Picks `option` in the playground control named `label`: a select or a row of segments. */
async function choose(page: Page, label: string, option: RegExp) {
  const rail = await showRail(page, "Props");
  const select = rail.getByRole("combobox", { name: label });
  if ((await select.count()) > 0) {
    await select.click();
    await page.getByRole("option", { name: option }).click();
  } else
    await rail
      .getByRole("radiogroup", { name: label })
      .getByRole("radio", { name: option })
      .click();
}

test.describe("US-MOT-63 Icon toggle, send flight and dismiss effect", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test("the toggle fills with a pop and a ring of dots on click, Enter or Space, and says it is pressed", async ({
    page,
  }) => {
    await openAnimation(page, "/interactions/icon-toggle");
    const like = stage(page).getByRole("button", { name: "Like" });
    await expect(like).toHaveAttribute("aria-pressed", "false");
    await like.click();
    await expect(like).toHaveAttribute("aria-pressed", "true");
    // The flourish is hidden from assistive tech.
    await expect(like.locator("[aria-hidden=true]").first()).toBeAttached();
    await like.press("Enter");
    await expect(like).toHaveAttribute("aria-pressed", "false");
    await like.press(" ");
    await expect(like).toHaveAttribute("aria-pressed", "true");
    for (const icon of [/bell/i, /star/i, /bookmark/i]) await choose(page, "Icon", icon);
    await expectCode(page, 'icon="bookmark"');
  });

  test("Send folds into a plane that flies off, and the button comes back saying Sent; it sends once", async ({
    page,
  }) => {
    await openAnimation(page, "/interactions/send-flight");
    const send = stage(page).locator("[data-send-flight]");
    await send.click();
    await send.click({ force: true });
    await expect(send).toHaveAttribute("data-send-flight", "sending");
    await expect(send).toHaveAttribute("aria-busy", "true");
    await expect(send).toHaveAttribute("data-send-flight", "sent");
    await expect(send).toContainText("Sent");
    await expect(send.locator("[aria-live]")).toHaveText("Sent");
    await expect(send).toHaveAccessibleName("Sent");
  });

  test("the card shreds, crumples or tears as its button is pressed, then leaves", async ({
    page,
  }) => {
    await openAnimation(page, "/interactions/dismiss-effect");
    for (const style of [/shred/i, /crumple/i, /tear/i]) {
      await choose(page, "Style", style);
      const discard = stage(page).getByRole("button", { name: "Discard draft" });
      await discard.click();
      await expect(
        stage(page).locator("[data-slot=dismiss-effect] [inert]").first(),
      ).toBeAttached();
      await expect(stage(page).getByRole("button", { name: "Bring it back" })).toBeVisible();
      await stage(page).getByRole("button", { name: "Bring it back" }).click();
    }
  });

  test("with reduced motion the toggle changes at once and Send shows Sent with a fade", async ({
    page,
  }) => {
    await openAnimation(page, "/interactions/icon-toggle");
    await toggleReducedMotion(page);
    const like = stage(page).getByRole("button", { name: "Like" });
    await like.click();
    await expect(like).toHaveAttribute("aria-pressed", "true");
    // The icon changes at once: no pop, no dots and no fade; only the button's own hover colour moves.
    expect(
      await like.evaluate(
        (element) =>
          element
            .getAnimations({ subtree: true })
            .filter((animation) => (animation.effect as KeyframeEffect).target !== element).length,
      ),
    ).toBe(0);

    await openAnimation(page, "/interactions/send-flight");
    await toggleReducedMotion(page);
    const send = stage(page).locator("[data-send-flight]");
    await send.click();
    await expect(send).toContainText("Sent");
  });

  test("their cards are in the Feedback family on Interactions", async ({ page }) => {
    await page.goto("/interactions");
    for (const name of ["icon-toggle", "send-flight", "dismiss-effect"]) {
      await expect(page.locator(`[data-effect="${name}"] [data-slot=effect-family]`)).toHaveText(
        /^Feedback/,
      );
    }
  });
});
