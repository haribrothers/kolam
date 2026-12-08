import AxeBuilder from "@axe-core/playwright";
import { motionPresets } from "@kolamui/motion";
import { tokens } from "@kolamui/tokens";
import { expect, type Page, test } from "@playwright/test";
import { easeCurve, easePath } from "../src/lib/motion-playground";

async function open(page: Page, query = "") {
  await page.goto(`/motion/playground${query}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Motion playground");
  await expect(page.locator("[data-ready]")).toBeVisible();
  await expect(page.getByRole("radio", { name: "fade", exact: true })).toBeVisible();
}

const subject = (page: Page) => page.getByTestId("playground-subject");
const presetRadio = (page: Page, name: string) =>
  page.getByRole("radiogroup", { name: "Preset" }).getByRole("radio", { name, exact: true });

async function pick(page: Page, name: string) {
  await page
    .getByRole("radiogroup", { name: "Preset" })
    .getByRole("radio", { name: new RegExp(`^${name}( 3D)?$`) })
    .click();
}

/** The subject's animation now: its name, timing and how many times it repeats. */
function playing(page: Page) {
  return subject(page).evaluate((element) => {
    if (!element.hasAttribute("data-playing")) return null;
    const animations = element
      .getAnimations({ subtree: true })
      .filter((animation) => animation.playState === "running");
    const style = getComputedStyle(element);
    return {
      name: style.animationName,
      duration: style.animationDuration,
      ease: style.animationTimingFunction,
      running: animations.length,
      iterations: animations.map((animation) => animation.effect?.getComputedTiming().iterations),
    };
  });
}

/** Marks the subject on show, so a test can tell when a replay puts a new one in its place. */
const mark = (page: Page) =>
  subject(page).evaluate((element) => {
    (element as HTMLElement).dataset.seen = "";
  });
const replaced = (page: Page) =>
  subject(page).evaluate((element) => !(element as HTMLElement).hasAttribute("data-seen"));

test.describe("US-MOT-07", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test("lists the 22 presets in the gallery's groups and plays fade-up on the sample toast", async ({
    page,
  }) => {
    await open(page);
    const radios = page.getByRole("radiogroup", { name: "Preset" }).getByRole("radio");
    await expect(radios).toHaveCount(22);
    const groups = page.locator("[data-group]");
    expect(await groups.evaluateAll((all) => all.map((group) => group.dataset.group))).toEqual([
      "enter",
      "exit",
      "layout",
      "attention",
      "kolam",
    ]);
    for (const [name, info] of Object.entries(motionPresets)) {
      await expect(
        page.locator(`[data-group="${info.group}"]`).getByRole("radio", {
          name: new RegExp(`^${name}( 3D)?$`),
        }),
      ).toHaveCount(1);
    }
    await expect(presetRadio(page, "fade-up")).toBeChecked();
    await expect(subject(page).getByText("Theme published")).toBeVisible();
    await expect(subject(page).getByText("kolam-turmeric is live on your site.")).toBeVisible();
    await expect(subject(page)).toHaveAttribute("data-motion", "fade-up");
  });

  test("stagger-list and collapse play on a five-row list", async ({ page }) => {
    await open(page);
    for (const name of ["stagger-list", "collapse"]) {
      await pick(page, name);
      await expect(subject(page)).toHaveAttribute("data-motion", name);
      await expect(subject(page).getByText("Theme published")).toHaveCount(1);
      await expect(subject(page).getByText("Team told")).toBeVisible();
      await expect(subject(page).locator("span.rounded-full")).toHaveCount(5);
    }
  });

  test("trace draws the kolam logo line, with Duration from 480 to 1200 ms", async ({ page }) => {
    await open(page);
    await pick(page, "trace");
    await expect(subject(page).locator("svg path").first()).toBeVisible();
    await expect(subject(page).getByText("Theme published")).toHaveCount(0);
    const slider = page.getByRole("slider", { name: "Duration" });
    await expect(slider).toHaveAttribute("min", "480");
    await expect(slider).toHaveAttribute("max", "1200");
    await slider.focus();
    await page.keyboard.press("Home");
    await expect(page.getByTestId("duration-label")).toHaveText("480 ms");
  });

  test("a loop plays until another preset is chosen, with the note", async ({ page }) => {
    await open(page);
    await expect(page.getByText("Loops while shown.")).toHaveCount(0);
    await pick(page, "pulse-ring");
    await expect(page.getByText("Loops while shown.")).toBeVisible();
    await expect
      .poll(async () => (await playing(page))?.iterations)
      .toEqual([Number.POSITIVE_INFINITY]);
    await page.waitForTimeout(2000);
    expect((await playing(page))?.iterations).toEqual([Number.POSITIVE_INFINITY]);
    await pick(page, "fade");
    await expect(page.getByText("Loops while shown.")).toHaveCount(0);
    await expect(subject(page)).toHaveAttribute("data-motion", "fade");
  });

  test("Duration moves in 20 ms steps from 80 to 1200 ms and shows its value", async ({ page }) => {
    await open(page);
    const slider = page.getByRole("slider", { name: "Duration" });
    await expect(page.getByTestId("duration-label")).toHaveText("200 ms");
    await slider.focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByTestId("duration-label")).toHaveText("220 ms");
    await page.keyboard.press("Home");
    await expect(page.getByTestId("duration-label")).toHaveText("80 ms");
    await page.keyboard.press("End");
    await expect(page.getByTestId("duration-label")).toHaveText("1200 ms");
    await expect.poll(async () => (await playing(page))?.duration).toBe("1.2s");
  });

  test("an Easing card shows its token's curve and takes the selected border when picked", async ({
    page,
  }) => {
    await open(page);
    for (const ease of ["standard", "enter", "exit", "linear"] as const) {
      await expect(page.locator(`svg[data-ease="${ease}"] path`)).toHaveAttribute(
        "d",
        easePath(easeCurve(tokens, ease), 32),
      );
    }
    const easing = page.getByRole("radiogroup", { name: "Easing" });
    await expect(easing.getByRole("radio", { name: "enter" })).toBeChecked();
    await easing.getByRole("radio", { name: "standard" }).click();
    await expect(easing.getByRole("radio", { name: "standard" })).toBeChecked();
    const card = page.locator("label", { has: page.locator('[data-ease-card="standard"]') });
    const primary = await page.evaluate(() => {
      const probe = document.createElement("i");
      probe.style.color = "var(--primary)";
      document.body.append(probe);
      const color = getComputedStyle(probe).color;
      probe.remove();
      return color;
    });
    await expect
      .poll(() => card.evaluate((element) => getComputedStyle(element).borderColor))
      .toBe(primary);
    await expect
      .poll(async () => (await playing(page))?.ease)
      .toBe(`cubic-bezier(${easeCurve(tokens, "standard").join(", ")})`);
  });

  test("each change replays the preview once, and Replay plays it again", async ({ page }) => {
    await open(page);
    const changes = [
      () => pick(page, "scale-in"),
      () =>
        page
          .getByRole("radiogroup", { name: "Easing" })
          .getByRole("radio", { name: "exit" })
          .click(),
      async () => {
        await page.getByRole("slider", { name: "Duration" }).focus();
        await page.keyboard.press("ArrowRight");
      },
      () => page.getByRole("button", { name: "Replay" }).click(),
    ];
    for (const [index, change] of changes.entries()) {
      await mark(page);
      await change();
      await expect.poll(() => replaced(page), `change ${index}`).toBe(true);
      await expect.poll(async () => (await playing(page))?.iterations).toEqual([1]);
    }
    // Only one toast is ever on the stage.
    await expect(page.getByTestId("playground-stage").getByText("Theme published")).toHaveCount(1);
  });

  test("an exit plays the toast leaving, then shows it again 600 ms later", async ({ page }) => {
    await open(page);
    await pick(page, "fade-out");
    // The longest exit, so the test is listening well before it ends.
    await page.getByRole("slider", { name: "Duration" }).focus();
    await page.keyboard.press("End");
    await expect(page.getByTestId("duration-label")).toHaveText("1200 ms");
    await expect(subject(page)).toHaveAttribute("data-motion", "fade-out");
    const ended = await subject(page).evaluate(
      (element) =>
        new Promise<number>((resolve) =>
          element.addEventListener("animationend", () => resolve(performance.now()), {
            once: true,
          }),
        ),
    );
    await expect(subject(page)).not.toHaveAttribute("data-motion");
    const shown = await page.evaluate(() => performance.now());
    expect(shown - ended).toBeGreaterThanOrEqual(600);
    await expect(subject(page).getByText("Theme published")).toBeVisible();
  });

  test("slide-in adds a From row and slide-out a To row: start, end, top, bottom", async ({
    page,
  }) => {
    await open(page);
    await expect(page.getByRole("radiogroup", { name: "From" })).toHaveCount(0);
    await pick(page, "slide-in");
    const from = page.getByRole("radiogroup", { name: "From" });
    expect(await from.getByRole("radio").evaluateAll((all) => all.length)).toBe(4);
    for (const side of ["start", "end", "top", "bottom"]) {
      await expect(from.getByRole("radio", { name: side, exact: true })).toBeVisible();
    }
    await expect(from.getByRole("radio", { name: "start" })).toBeChecked();
    await from.getByRole("radio", { name: "top" }).click();
    await expect(subject(page)).toHaveAttribute("data-motion-from", "top");
    await pick(page, "slide-out");
    const to = page.getByRole("radiogroup", { name: "To" });
    await expect(to.getByRole("radio", { name: "end" })).toBeChecked();
    await to.getByRole("radio", { name: "bottom" }).click();
    await expect(subject(page)).toHaveAttribute("data-motion-to", "bottom");
  });

  test("pop disables Duration and Easing with the spring hint", async ({ page }) => {
    await open(page);
    await pick(page, "pop");
    await expect(page.getByText("Springs set their own timing.")).toBeVisible();
    await expect(page.getByRole("slider", { name: "Duration" })).toBeDisabled();
    for (const radio of await page
      .getByRole("radiogroup", { name: "Easing" })
      .getByRole("radio")
      .all()) {
      await expect(radio).toBeDisabled();
    }
    await pick(page, "fade");
    await expect(page.getByRole("slider", { name: "Duration" })).toBeEnabled();
  });

  test("opens with the preset a gallery card asked for", async ({ page }) => {
    await open(page, "?preset=wiggle");
    await expect(presetRadio(page, "wiggle")).toBeChecked();
    await expect(subject(page)).toHaveAttribute("data-motion", "wiggle");
  });

  test("← goes back to the preset gallery", async ({ page }) => {
    await open(page);
    await page.getByRole("link", { name: "Back to the motion presets" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Motion presets");
  });

  test("the Reduced motion switch plays every preset as a short fade, with the note", async ({
    page,
  }) => {
    await open(page);
    const note = "With reduced motion on, every preset plays as a 120 ms fade.";
    await expect(page.getByText(note)).toHaveCount(0);
    await page.getByRole("switch", { name: "Reduced motion" }).click();
    await expect(page.getByText(note)).toBeVisible();
    await pick(page, "tilt-in");
    await expect.poll(async () => (await playing(page))?.name).toBe("k-fade");
    expect((await playing(page))?.duration).toBe("0.12s");
  });

  test.describe("with reduced motion", () => {
    test.use({ reducedMotion: "reduce" });

    test("every preset plays as a 120 ms fade and the note stays", async ({ page }) => {
      await open(page);
      const note = page.getByText("With reduced motion on, every preset plays as a 120 ms fade.");
      await expect(note).toBeVisible();
      await expect.poll(async () => (await playing(page))?.name).toBe("k-fade");
      expect((await playing(page))?.duration).toBe("0.12s");
      await pick(page, "slide-in-right");
      await expect(note).toBeVisible();
      await expect.poll(async () => (await playing(page))?.name).toBe("k-fade");
    });
  });

  for (const look of ["light", "dark", "high-contrast"] as const) {
    for (const width of [1440, 390]) {
      test(`has no axe violations (${look}, ${width} px)`, async ({ page }) => {
        await page.setViewportSize({ width, height: 1000 });
        if (look === "high-contrast") {
          await page.addInitScript(() => {
            const mark = () =>
              document.documentElement?.setAttribute("data-theme", "high-contrast");
            if (document.documentElement) return mark();
            new MutationObserver((_, observer) => {
              if (!document.documentElement) return;
              mark();
              observer.disconnect();
            }).observe(document, { childList: true });
          });
        }
        await page.emulateMedia({ colorScheme: look === "dark" ? "dark" : "light" });
        await open(page);
        await pick(page, "slide-in");
        const results = await new AxeBuilder({ page }).analyze();
        expect(results.violations).toEqual([]);
      });
    }
  }
});
