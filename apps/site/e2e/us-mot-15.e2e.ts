import { motionSchemes, tokens } from "@kolamui/tokens";
import { expect, type Page, test } from "@playwright/test";

// The Motion docs list the five motion schemes from the token data. Play opens the real dialog
// in the stage beside the table with that scheme's tokens set on the stage, so it opens with the
// scheme's base duration and enter easing; the caption names the scheme and its timing. The
// Motion moments table lists every moment token with its default.

/** A CSS time, such as "200ms" or ".2s", in ms. */
const ms = (value: string) => Number.parseFloat(value) * (/\ds$/.test(value.trim()) ? 1000 : 1);

/**
 * Presses Play for a scheme and returns the dialog panel's opening transitions, read in the same
 * task as the press so even the shortest scheme is caught while it runs.
 */
async function play(page: Page, scheme: string) {
  const button = page.getByRole("button", { name: `Play ${scheme}` });
  await button.scrollIntoViewIfNeeded();
  return button.evaluate(async (play) => {
    const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
    const stage = document.querySelector("[data-testid=scheme-stage]") as HTMLElement;
    // Each Play opens a new panel; the one already there may still be opening from page load.
    const before = stage.querySelector("[data-slot=dialog-content]");
    (play as HTMLElement).focus();
    (play as HTMLElement).click();
    for (let i = 0; i < 60; i++) {
      const panel = stage.querySelector("[data-slot=dialog-content]");
      const running = panel && panel !== before ? panel.getAnimations() : [];
      if (running.length > 0) {
        return running.map((animation) => ({
          property: String((animation as CSSTransition).transitionProperty),
          duration: Number(animation.effect?.getComputedTiming().duration),
          easing: String(animation.effect?.getComputedTiming().easing),
        }));
      }
      await frame();
    }
    return [];
  });
}

test.describe("US-MOT-15 motion schemes on the Motion page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/docs/motion");
  });

  test("places Motion schemes and Motion moments after Motion tokens and before Reduced motion", async ({
    page,
  }) => {
    // The page's own sections, not the stage dialog's title.
    await expect(page.getByTestId("scheme-stage")).toBeAttached();
    const headings = await page.evaluate(() =>
      [...document.querySelectorAll("main h2")]
        .filter((heading) => !heading.closest("[inert]"))
        .map((heading) => heading.textContent ?? ""),
    );
    const at = (name: string) => headings.indexOf(name);
    expect(at("Motion schemes")).toBe(at("Motion tokens") + 1);
    expect(at("Motion moments")).toBe(at("Motion schemes") + 1);
    expect(at("Motion moments")).toBeLessThan(at("Reduced motion"));
    await expect(page.getByText("npx kolamui theme set motion=expressive")).toBeVisible();
  });

  test("the schemes table matches the token data", async ({ page }) => {
    const table = page.getByRole("table", { name: "Motion schemes" });
    const rows = table.locator("tbody tr");
    await expect(rows).toHaveCount(motionSchemes.length);
    for (const [index, name] of motionSchemes.entries()) {
      const values = tokens.motion.schemes[name];
      const durations = [
        values["duration-fast"],
        values["duration-base"],
        values["duration-slow"],
        values["duration-slower"],
      ].map(ms);
      const cells = rows.nth(index).getByRole("cell");
      await expect(cells.nth(0)).toContainText(name);
      await expect(cells.nth(0)).toContainText(values.usage.split(". ")[0] as string);
      await expect(cells.nth(1)).toHaveText(`${durations.join(" · ")} ms`);
      await expect(cells.nth(2)).toHaveText(values["ease-enter"]);
    }
  });

  test("the moments table matches the token data", async ({ page }) => {
    const rows = page.getByRole("table", { name: "Motion moments" }).locator("tbody tr");
    await expect(rows).toHaveCount(tokens.motion.moments.tokens.length);
    for (const [index, token] of tokens.motion.moments.tokens.entries()) {
      const cells = rows.nth(index).getByRole("cell");
      await expect(rows.nth(index)).toHaveAttribute("data-token", token.name);
      await expect(cells.nth(0)).toContainText(`--${token.name}`);
      await expect(cells.nth(1)).toHaveText(token.value);
      await expect(cells.nth(2)).toHaveText(token.usage.replace(/\.$/, ""));
    }
    for (const line of [
      "--press-scale: 0.97;",
      "--dialog-enter-scale: 1;",
      "--dialog-enter-y: 24px;",
      "--switch-thumb-stretch: 1.2;",
    ]) {
      await expect(page.getByText(line, { exact: false }).first()).toBeVisible();
    }
  });

  for (const name of motionSchemes) {
    test(`Play ${name} opens the dialog with the ${name} timing`, async ({ page }) => {
      const values = tokens.motion.schemes[name];
      const opening = await play(page, name);
      const panel = opening.find((animation) => animation.property === "opacity");
      expect(panel?.duration).toBe(ms(values["duration-base"]));
      const stage = page.getByTestId("scheme-stage");
      await expect(stage).toHaveAttribute("data-scheme", name);
      // The scheme's tokens apply on the stage only; the page keeps the site's own.
      const base = (target: string) =>
        page.evaluate(
          (selector) =>
            getComputedStyle(document.querySelector(selector) as Element).getPropertyValue(
              "--duration-base",
            ),
          target,
        );
      expect(ms(await base("[data-testid=scheme-stage]"))).toBe(ms(values["duration-base"]));
      const standard = tokens.motion.duration.find((token) => token.name === "duration-base");
      expect(ms(await base(":root"))).toBe(ms(String(standard?.value)));
      const caption = page.getByTestId("scheme-caption");
      await expect(caption).toContainText(`${name} · dialog`);
      await expect(caption).toContainText(
        `${ms(values["duration-base"])}ms · ${name === "expressive" ? "emphasized enter" : "enter"}`,
      );
      await expect(
        page.getByRole("table", { name: "Motion schemes" }).locator(`tr[data-scheme=${name}]`),
      ).toHaveAttribute("data-current", "");
    });
  }

  test("Play keeps focus on the button and plays again when pressed again", async ({ page }) => {
    const button = page.getByRole("button", { name: "Play snappy" });
    await button.click();
    await expect(page.getByTestId("scheme-caption")).toContainText("snappy · dialog");
    await expect(button).toBeFocused();
    const again = await play(page, "snappy");
    expect(again.length).toBeGreaterThan(0);
  });

  test("with reduced motion Play only fades the dialog in", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.reload();
    const opening = await play(page, "expressive");
    for (const animation of opening) expect(animation.property).toBe("opacity");
  });
});
