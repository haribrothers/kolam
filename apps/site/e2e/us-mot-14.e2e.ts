import { motionPresetFiles } from "@kolamui/registry";
import { expect, type Locator, type Page, test } from "@playwright/test";

async function open(page: Page) {
  await page.goto("/docs/motion");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Motion");
  await page.getByRole("heading", { name: "Make your own preset" }).scrollIntoViewIfNeeded();
}

const button = (page: Page) => page.getByRole("button", { name: "Replay drop-in" });
/** The whole tile: the button and the toast shown over it. */
const tile = (page: Page) => page.locator("[data-slot=own-preset-tile]");
const section = (page: Page) => page.locator("[data-slot=own-preset]");
const sample = (page: Page, id: string) => section(page).locator(`[data-sample="${id}"] pre`);

/** The animation the tile's toast is playing, or null when it sits still. */
function playing(shown: Locator) {
  return shown.evaluate((element) => {
    const toast = element.querySelector<HTMLElement>("[data-playing]");
    if (!toast) return null;
    const style = getComputedStyle(toast);
    return {
      preset: toast.dataset.motion,
      name: style.animationName,
      duration: style.animationDuration,
      ease: style.animationTimingFunction,
    };
  });
}

/** Marks the toast now playing, so a later play can be told apart from it. */
const mark = (shown: Locator) =>
  shown.locator("[data-playing]").evaluate((element) => {
    (element as HTMLElement & { marked?: true }).marked = true;
  });
const marked = (shown: Locator) =>
  shown
    .locator("[data-playing]")
    .evaluate((element) => Boolean((element as HTMLElement & { marked?: true }).marked));

const dropIn = { preset: "drop-in", name: "drop-in", duration: "0.2s" };

test.describe("US-MOT-14", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("the section sits between Reduced motion and Page changes, with its four steps", async ({
    page,
  }) => {
    await open(page);
    const headings = await page.getByRole("heading", { level: 2 }).allTextContents();
    const at = headings.indexOf("Make your own preset");
    expect(headings.slice(at - 1, at + 2)).toEqual([
      "Reduced motion",
      "Make your own preset",
      "Page changes",
    ]);
    await expect(page.getByText("works like the built-in ones")).toBeVisible();
    await expect(
      section(page).getByRole("list", { name: "Steps" }).getByRole("heading"),
    ).toHaveText(["Create it", "Shape the movement", "Name it", "Use it"]);
    for (const title of ["Springs", "Checks", "Share it"]) {
      await expect(section(page).getByRole("heading", { name: title })).toBeVisible();
    }
    await expect(section(page)).toContainText("next to the 22 built-in names");
    await expect(section(page)).toContainText("kolam add @acme/drop-in");
  });

  test("the tile sits still on load and shows the toast with the preset's name and timing", async ({
    page,
  }) => {
    await open(page);
    await page.waitForTimeout(300);
    expect(await playing(tile(page))).toBeNull();
    await expect(tile(page)).toContainText("Theme published");
    await expect(tile(page)).toContainText("Acme · v1.4");
    await expect(tile(page).locator("code")).toHaveText("drop-in");
    await expect(tile(page)).toContainText("200ms · ease-enter");
  });

  test("the tile plays the example preset once on hover, on focus and on click", async ({
    page,
  }) => {
    await open(page);
    await button(page).hover();
    await expect.poll(() => playing(tile(page))).toMatchObject(dropIn);
    // It is the real preset: its own keyframes, on the scheme's enter easing.
    expect((await playing(tile(page)))?.ease).toBe("cubic-bezier(0, 0, 0.2, 1)");
    // Once: it finishes and stays shown, in place.
    const toast = tile(page).locator("[data-playing]");
    await expect
      .poll(() => toast.evaluate((element) => element.getAnimations()[0]?.playState ?? "finished"))
      .toBe("finished");
    expect(await toast.evaluate((element) => getComputedStyle(element).opacity)).toBe("1");

    await page.mouse.move(0, 0);
    await mark(tile(page));
    await button(page).focus();
    await expect.poll(() => marked(tile(page))).toBe(false);
    await expect.poll(() => playing(tile(page))).toMatchObject(dropIn);

    await mark(tile(page));
    await button(page).click();
    await expect.poll(() => marked(tile(page))).toBe(false);
    await expect.poll(() => playing(tile(page))).toMatchObject(dropIn);
  });

  test("the button is named for what it does and holds no other text", async ({ page }) => {
    await open(page);
    await expect(button(page)).toHaveAccessibleName("Replay drop-in");
    await expect(button(page)).toHaveText("");
  });

  test("the keyboard reaches the tile and plays it", async ({ page }) => {
    await open(page);
    await button(page).focus();
    await expect(button(page)).toBeFocused();
    await mark(tile(page));
    await page.keyboard.press("Enter");
    await expect.poll(() => marked(tile(page))).toBe(false);
  });

  test.describe("with reduced motion", () => {
    test.use({ reducedMotion: "reduce" });

    test("the tile plays the preset's reduced form: a short fade", async ({ page }) => {
      await open(page);
      await button(page).click();
      await expect
        .poll(() => playing(tile(page)))
        .toMatchObject({ preset: "drop-in", name: "k-fade", duration: "0.12s" });
    });
  });

  test("the code samples are the files kolam motion new writes", async ({ page }) => {
    await open(page);
    const files = motionPresetFiles("drop-in");
    await expect(sample(page, "create")).toHaveText("npx kolamui motion new drop-in");
    expect((await sample(page, "css").textContent())?.trimEnd()).toBe(files.css.content.trimEnd());
    expect((await sample(page, "module").textContent())?.trimEnd()).toBe(
      files.module.content.trimEnd(),
    );
    await expect(section(page).locator('[data-sample="css"]')).toContainText(
      "lib/motion/drop-in.css",
    );
    await expect(section(page).locator('[data-sample="module"]')).toContainText(
      "lib/motion/drop-in.ts",
    );
    await expect(sample(page, "use")).toContainText('<Motion preset="drop-in">');
    await expect(sample(page, "spring")).toContainText('spring: "bouncy"');
    expect(((await sample(page, "check").textContent()) ?? "").trimEnd().split("\n")).toEqual([
      "$ npx kolamui check",
      "✖ Preset slide-down has no reduced-motion form.",
      "! slide-down.css:14 uses 300ms. Use --duration-slow.",
    ]);
  });

  test("the CLI reference lists kolam motion new", async ({ page }) => {
    await page.goto("/docs/cli");
    await expect(page.locator("#kolam-motion-new")).toBeVisible();
    await expect(page.getByText("kolam motion new [options] <name>")).toBeVisible();
  });

  test("on a phone the steps and the tile stack, and nothing in the section is cut off", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await open(page);
    const steps = await section(page).getByRole("list", { name: "Steps" }).boundingBox();
    const box = await tile(page).boundingBox();
    expect(box?.y).toBeGreaterThan((steps?.y ?? 0) + (steps?.height ?? 0) - 1);
    // The section and each block in it stay inside the screen; long code lines scroll in place.
    const widest = await section(page).evaluate((element) =>
      Math.max(
        ...[element, ...element.querySelectorAll("[data-slot=docs-code-block], button, p")].map(
          (node) => node.getBoundingClientRect().right,
        ),
      ),
    );
    expect(widest).toBeLessThanOrEqual(390);
  });
});
