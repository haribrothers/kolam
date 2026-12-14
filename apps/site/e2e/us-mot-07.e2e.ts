import AxeBuilder from "@axe-core/playwright";
import { motionPresets } from "@kolamui/motion";
import { tokens } from "@kolamui/tokens";
import { expect, type Page, test } from "@playwright/test";
import { easePath } from "../src/lib/live-playground/controls";
import { easeCurve } from "../src/lib/preset-page";

async function open(page: Page, path: string) {
  await page.goto(path);
  await expect(page.locator("[data-testid=preset-playground][data-ready]")).toBeVisible();
}

const subject = (page: Page) => page.getByTestId("playground-subject");
const panel = (page: Page) => page.getByTestId("customise-panel");
const easing = (page: Page) => panel(page).getByRole("radiogroup", { name: "Easing" });
const query = (page: Page) => new URL(page.url()).search;
const shownValue = (page: Page, label: string) =>
  panel(page)
    .locator("[data-testid=customise-controls] > div")
    .filter({ hasText: label })
    .first()
    .locator("[data-slot=control-value]");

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

test.describe("US-MOT-07 Tune a preset on its own page", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test("fade-up has its breadcrumb, title, lead, tags and the sample toast", async ({ page }) => {
    await open(page, "/motion/fade-up");
    await expect(
      page.getByRole("navigation", { name: "Breadcrumb" }).getByRole("listitem"),
    ).toHaveText(["Motion", "Enter"]);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("fade-up");
    await expect(page.locator("main header p").first()).toContainText(
      "Rises 12 px while it fades in.",
    );
    await expect(page.getByTestId("preset-tags").getByRole("listitem")).toHaveText([
      "Enter",
      "CSS",
    ]);
    await expect(subject(page)).toHaveAttribute("data-motion", "fade-up");
    await expect(subject(page).getByText("Theme published")).toBeVisible();
    await expect(subject(page).getByText("kolam-turmeric is live on your site.")).toBeVisible();
    await expect(page.getByTestId("stage-caption")).toHaveText("fade-up · 200 ms · enter");
    // No Look select until the looks are built: the Theme select is the only one.
    await expect(page.getByTestId("playground-toolbar").getByRole("combobox")).toHaveCount(1);
    for (const heading of ["Usage", "Reduced motion", "Timing", "Related presets"]) {
      await expect(page.getByRole("heading", { level: 2, name: heading })).toBeVisible();
    }
    await expect(
      page.getByRole("navigation", { name: "On this page" }).getByRole("link"),
    ).toHaveText(["Playground", "Usage", "Reduced motion", "Timing", "Related presets"]);
    for (const name of [/Copy prompt/, /Copy as Markdown/, /Copy page/]) {
      await expect(page.getByRole("button", { name })).toHaveCount(0);
    }
  });

  test("tags a JavaScript, a 3D and a looping preset", async ({ page }) => {
    for (const [name, tags] of [
      ["pop", ["Enter", "JS"]],
      ["flip-in", ["Enter", "CSS", "3D"]],
      ["pulse-ring", ["Attention", "CSS", "Loops"]],
    ] as const) {
      await open(page, `/motion/${name}`);
      await expect(page.getByTestId("preset-tags").getByRole("listitem"), name).toHaveText([
        ...tags,
      ]);
    }
  });

  test('lists the groups under "MOTION" with the current one open, then "All presets" and "Motion docs"', async ({
    page,
  }) => {
    await open(page, "/motion/wiggle");
    const menu = page.getByRole("navigation", { name: "Motion" });
    for (const group of ["Enter", "Exit", "Layout", "Attention", "Kolam"]) {
      await expect(menu.getByRole("button", { name: group })).toBeVisible();
    }
    await expect(menu.getByRole("button", { name: "Attention" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    await expect(menu.getByRole("button", { name: "Enter" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    await expect(menu.getByRole("link", { name: "wiggle", exact: true })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(menu.getByRole("link", { name: "shake", exact: true })).toHaveAttribute(
      "href",
      "/motion/shake",
    );
    await menu.getByRole("button", { name: "Enter" }).click();
    await expect(menu.getByRole("link", { name: /^flip-in/ })).toContainText("3D");
    const links = menu.getByRole("link");
    await expect(links.nth(-2)).toHaveText("All presets");
    await expect(links.last()).toHaveText("Motion docs");
    await expect(menu.getByRole("link", { name: "All presets" })).toHaveAttribute(
      "href",
      "/motion",
    );
    await expect(menu.getByRole("link", { name: "Motion docs" })).toHaveAttribute(
      "href",
      "/docs/motion",
    );
    // Every preset has its page in the menu.
    for (const group of ["Exit", "Layout", "Kolam"]) {
      await menu.getByRole("button", { name: group }).click();
    }
    for (const name of Object.keys(motionPresets)) {
      await expect(menu.locator(`a[href="/motion/${name}"]`), name).toHaveCount(1);
    }
  });

  test("stagger-list and collapse play on a five-row list; stagger-list adds Stagger", async ({
    page,
  }) => {
    for (const name of ["stagger-list", "collapse"]) {
      await open(page, `/motion/${name}`);
      await expect(subject(page)).toHaveAttribute("data-motion-list", name);
      await expect(subject(page).locator(":scope > div")).toHaveCount(5);
      await expect(subject(page).getByText("Team told")).toBeVisible();
    }
    await expect(panel(page).getByRole("slider", { name: "Stagger" })).toHaveCount(0);

    await open(page, "/motion/stagger-list");
    const stagger = panel(page).getByRole("slider", { name: "Stagger" });
    await expect(stagger).toHaveAttribute("min", "20");
    await expect(stagger).toHaveAttribute("max", "120");
    await expect(stagger).toHaveAttribute("step", "10");
    await expect(shownValue(page, "Stagger")).toHaveText("40 ms");
    await stagger.focus();
    await page.keyboard.press("ArrowRight");
    await expect(shownValue(page, "Stagger")).toHaveText("50 ms");
    const delays = await subject(page)
      .locator(":scope > div")
      .evaluateAll((rows) => rows.map((row) => getComputedStyle(row).animationDelay));
    expect(delays).toEqual(["0s", "0.05s", "0.1s", "0.15s", "0.2s"]);
  });

  test("trace draws the kolam logo line, with Duration from 480 to 1200 ms", async ({ page }) => {
    await open(page, "/motion/trace");
    await expect(subject(page).locator("svg path").first()).toBeVisible();
    await expect(subject(page).getByText("Theme published")).toHaveCount(0);
    const slider = panel(page).getByRole("slider", { name: "Duration" });
    await expect(slider).toHaveAttribute("min", "480");
    await expect(slider).toHaveAttribute("max", "1200");
    await slider.focus();
    await page.keyboard.press("Home");
    await expect(shownValue(page, "Duration")).toHaveText("480 ms");
  });

  test("a loop plays while the page is shown, with the note", async ({ page }) => {
    await open(page, "/motion/fade");
    await expect(page.getByTestId("loop-note")).toHaveCount(0);
    await open(page, "/motion/pulse-ring");
    await expect(page.getByTestId("loop-note")).toHaveText("Loops while shown.");
    await expect
      .poll(async () => (await playing(page))?.iterations)
      .toEqual([Number.POSITIVE_INFINITY]);
    await page.waitForTimeout(2000);
    expect((await playing(page))?.iterations).toEqual([Number.POSITIVE_INFINITY]);
  });

  test("Duration moves in 20 ms steps from 80 to 1200 ms and Delay from 0 to 1000 ms", async ({
    page,
  }) => {
    await open(page, "/motion/fade-up");
    const duration = panel(page).getByRole("slider", { name: "Duration" });
    await expect(shownValue(page, "Duration")).toHaveText("200 ms");
    await duration.focus();
    await page.keyboard.press("ArrowRight");
    await expect(shownValue(page, "Duration")).toHaveText("220 ms");
    await page.keyboard.press("Home");
    await expect(shownValue(page, "Duration")).toHaveText("80 ms");
    await page.keyboard.press("End");
    await expect(shownValue(page, "Duration")).toHaveText("1,200 ms");
    await expect.poll(async () => (await playing(page))?.duration).toBe("1.2s");

    const delay = panel(page).getByRole("slider", { name: "Delay" });
    await expect(delay).toHaveAttribute("min", "0");
    await expect(delay).toHaveAttribute("max", "1000");
    await expect(delay).toHaveAttribute("step", "20");
    await expect(shownValue(page, "Delay")).toHaveText("0 ms");
    await delay.focus();
    await page.keyboard.press("ArrowRight");
    await expect(shownValue(page, "Delay")).toHaveText("20 ms");
    await expect(subject(page)).toHaveCSS("animation-delay", "0.02s");
  });

  test("the Easing cards draw their token's curve and take the selected border when picked", async ({
    page,
  }) => {
    await open(page, "/motion/fade-up");
    const cards = easing(page).getByRole("radio");
    await expect(cards).toHaveCount(4);
    for (const ease of ["standard", "enter", "exit", "linear"]) {
      await expect(page.locator(`svg[data-ease="${ease}"] path`)).toHaveAttribute(
        "d",
        easePath(easeCurve(tokens, ease), 32),
      );
    }
    await expect(easing(page).getByRole("radio", { name: "enter" })).toBeChecked();
    await easing(page).getByRole("radio", { name: "standard" }).click();
    await expect(easing(page).getByRole("radio", { name: "standard" })).toBeChecked();
    await expect(shownValue(page, "Easing")).toHaveText("standard");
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

  test("each change replays the preset once, Replay plays it again and Reset brings back the defaults", async ({
    page,
  }) => {
    await open(page, "/motion/scale-in");
    const changes = [
      () => easing(page).getByRole("radio", { name: "exit" }).click(),
      async () => {
        await panel(page).getByRole("slider", { name: "Duration" }).focus();
        await page.keyboard.press("ArrowRight");
      },
      () => page.getByTestId("playground-toolbar").getByRole("radio", { name: "RTL" }).click(),
      () => page.getByTestId("playground-toolbar").getByRole("button", { name: "Replay" }).click(),
    ];
    for (const [index, change] of changes.entries()) {
      await mark(page);
      await change();
      await expect.poll(() => replaced(page), `change ${index}`).toBe(true);
      await expect.poll(async () => (await playing(page))?.iterations).toEqual([1]);
    }
    // Only one toast is ever on the stage.
    await expect(page.getByTestId("playground-stage").getByText("Theme published")).toHaveCount(1);
    expect(query(page)).toBe("?duration=220&ease=exit");

    await mark(page);
    await panel(page).getByRole("button", { name: "Reset" }).click();
    await expect.poll(() => replaced(page)).toBe(true);
    await expect(easing(page).getByRole("radio", { name: "enter" })).toBeChecked();
    await expect(shownValue(page, "Duration")).toHaveText("200 ms");
    await expect.poll(() => query(page)).toBe("");
  });

  test("an exit plays the toast leaving, then shows it again 600 ms later", async ({ page }) => {
    await open(page, "/motion/fade-out?duration=1200");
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
    await open(page, "/motion/fade-up");
    await expect(panel(page).getByRole("radiogroup", { name: "From" })).toHaveCount(0);
    await open(page, "/motion/slide-in");
    const from = panel(page).getByRole("radiogroup", { name: "From" });
    await expect(from.getByRole("radio")).toHaveText(["start", "end", "top", "bottom"]);
    await expect(from.getByRole("radio", { name: "start" })).toBeChecked();
    await from.getByRole("radio", { name: "top" }).click();
    await expect(subject(page)).toHaveAttribute("data-motion-from", "top");
    expect(query(page)).toBe("?from=top");

    await open(page, "/motion/slide-out");
    const to = panel(page).getByRole("radiogroup", { name: "To" });
    await expect(to.getByRole("radio", { name: "end" })).toBeChecked();
    await to.getByRole("radio", { name: "bottom" }).click();
    await expect(subject(page)).toHaveAttribute("data-motion-to", "bottom");
  });

  test("pop disables Duration and Easing with the spring hint", async ({ page }) => {
    await open(page, "/motion/pop");
    await expect(page.getByTestId("spring-hint")).toHaveText("Springs set their own timing.");
    await expect(panel(page).getByRole("slider", { name: "Duration" })).toBeDisabled();
    await expect(shownValue(page, "Duration")).toHaveText("spring");
    for (const radio of await easing(page).getByRole("radio").all()) {
      await expect(radio).toBeDisabled();
    }
    await expect(panel(page).getByRole("slider", { name: "Delay" })).toBeEnabled();
    await expect(page.getByTestId("stage-caption")).toHaveText("pop · spring-bouncy");
    await open(page, "/motion/fade");
    await expect(page.getByTestId("spring-hint")).toHaveCount(0);
    await expect(panel(page).getByRole("slider", { name: "Duration" })).toBeEnabled();
  });

  test("restores the settings from the query string, and drops values a control can't take", async ({
    page,
  }) => {
    await open(page, "/motion/fade-up?duration=320&ease=standard&delay=100");
    await expect(shownValue(page, "Duration")).toHaveText("320 ms");
    await expect(shownValue(page, "Delay")).toHaveText("100 ms");
    await expect(easing(page).getByRole("radio", { name: "standard" })).toBeChecked();
    await expect.poll(async () => (await playing(page))?.duration).toBe("0.32s");

    await open(page, "/motion/fade-up?duration=333&ease=bouncy&delay=100");
    await expect.poll(() => query(page)).toBe("?delay=100");
    await expect(shownValue(page, "Duration")).toHaveText("200 ms");
    await expect(easing(page).getByRole("radio", { name: "enter" })).toBeChecked();

    // A spring's timing can't be set from the address either.
    await open(page, "/motion/pop?duration=320");
    await expect.poll(() => query(page)).toBe("");
  });

  test("the old playground address redirects to the preset's page", async ({ page, request }) => {
    const moves: [string, string][] = [
      ["/motion/playground?preset=pop", "/motion/pop"],
      ["/motion/playground", "/motion/fade-up"],
      ["/motion/playground?preset=warp", "/motion/fade-up"],
    ];
    for (const [from, to] of moves) {
      const response = await request.get(from, { maxRedirects: 0 });
      expect(response.status(), from).toBe(308);
      expect(new URL(response.headers().location ?? "", "http://x").pathname, from).toBe(to);
    }
    await page.goto("/motion/playground?preset=wiggle");
    await expect(page).toHaveURL(/\/motion\/wiggle$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("wiggle");
  });

  test("the toolbar's Reduced motion switch plays the reduced form and the line says what it is", async ({
    page,
  }) => {
    await open(page, "/motion/fade-up");
    await expect(page.getByTestId("customise-note")).toHaveText(
      "Reduced motion: plays as a 120 ms fade, with no rise.",
    );
    await page
      .getByTestId("playground-toolbar")
      .getByRole("switch", { name: "Reduced motion" })
      .click();
    await expect.poll(async () => (await playing(page))?.name).toBe("k-fade");
    expect((await playing(page))?.duration).toBe("0.12s");

    await open(page, "/motion/shake");
    await expect(page.getByTestId("customise-note")).toHaveText(
      "Reduced motion: plays nothing; it stays where it is.",
    );
    await page
      .getByTestId("playground-toolbar")
      .getByRole("switch", { name: "Reduced motion" })
      .click();
    await expect.poll(async () => (await playing(page))?.name).toBe("none");
  });

  test("the sections say how to use it, its reduced form, its timing and related presets", async ({
    page,
    request,
  }) => {
    await open(page, "/motion/fade-up");
    await expect(page.locator("main")).toContainText("npx kolamui add motion");
    await expect(page.getByTestId("preset-usage")).toContainText('<Motion preset="fade-up">');
    await expect(page.getByTestId("preset-usage")).toContainText(
      ".card { animation: k-fade-up var(--duration-base) var(--ease-enter); }",
    );
    await expect(page.getByTestId("preset-reduced")).toContainText(
      "With reduced motion on, fade-up plays as a 120 ms fade, with no rise.",
    );
    const rows = page.getByTestId("preset-timing").locator("tbody tr");
    await expect(rows.locator("td:first-child")).toHaveText([
      "Duration",
      "Easing",
      "Distance",
      "Exit",
    ]);
    await expect(rows.nth(3)).toContainText("fade-out");
    const related = page.getByTestId("related-presets").getByRole("link");
    await expect(related).toHaveCount(3);
    await expect(related.first()).toHaveAttribute("href", "/motion/fade");

    // An exit's usage shows MotionPresence.
    await open(page, "/motion/scale-out");
    await expect(page.getByTestId("preset-usage")).toContainText('exit="scale-out"');

    // The page's Markdown copy.
    const markdown = await request.get("/motion/fade-up.md");
    expect(markdown.status()).toBe(200);
    const text = await markdown.text();
    expect(text).toContain("# fade-up");
    expect(text).toContain("## Reduced motion");
    expect(text).toContain("## Timing");
    expect((await request.get("/motion/warp.md")).status()).toBe(404);
    const llms = await (await request.get("/llms.txt")).text();
    expect(llms).toContain("## Motion presets");
    expect(llms).toContain("/motion/fade-up.md");
  });

  test("search finds a preset's page", async ({ page }) => {
    await page.goto("/docs/installation");
    await page.keyboard.press("ControlOrMeta+k");
    const dialog = page.getByRole("dialog", { name: "Search Kolam" });
    await dialog.getByRole("combobox").fill("wiggle");
    const option = dialog.getByRole("option", { name: /wiggle/ }).first();
    await expect(option).toContainText("Motion / Attention");
    await option.click();
    await expect(page).toHaveURL(/\/motion\/wiggle$/);
  });

  test.describe("with reduced motion", () => {
    test.use({ reducedMotion: "reduce" });

    test("a preset plays as a 120 ms fade, and wiggle plays nothing", async ({ page }) => {
      await open(page, "/motion/slide-in-right");
      await expect.poll(async () => (await playing(page))?.name).toBe("k-fade");
      expect((await playing(page))?.duration).toBe("0.12s");
      await open(page, "/motion/wiggle");
      await expect.poll(async () => (await playing(page))?.name).toBe("none");
    });
  });

  test.describe("on a phone", () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

    test("stacks the stage, a collapsed Customise and the code, in that order", async ({
      page,
    }) => {
      await open(page, "/motion/fade-up");
      const top = async (testId: string) =>
        (await page.getByTestId(testId).boundingBox())?.y ?? Number.NaN;
      const [stage, customise, codePanel] = [
        await top("playground-stage"),
        await top("customise-panel"),
        await top("code-panel"),
      ];
      expect(stage).toBeLessThan(customise);
      expect(customise).toBeLessThan(codePanel);
      const toggle = panel(page).getByRole("button", { name: "Customise" });
      await expect(toggle).toHaveAttribute("aria-expanded", "false");
      await expect(page.getByTestId("customise-controls")).toBeHidden();
      await toggle.click();
      await expect(easing(page)).toBeVisible();
      await easing(page).getByRole("radio", { name: "standard" }).click();
      await expect(page.getByTestId("playground-code")).toContainText('ease="standard"');
      // The share link wraps between its parts, never inside a word.
      const comment = page.getByTestId("share-comment");
      await expect(comment).toContainText("/motion/fade-up?ease=standard");
      expect(await comment.locator("wbr").count()).toBeGreaterThan(0);
    });
  });
});

const highContrast = async (page: Page) => {
  await page
    .getByTestId("playground-toolbar")
    .getByRole("radio", { name: "High contrast" })
    .click();
  await page.evaluate(() => document.documentElement.setAttribute("data-theme", "high-contrast"));
};

for (const look of ["light", "dark", "high-contrast"] as const) {
  for (const width of [1440, 390]) {
    test(`US-MOT-07 preset pages have no axe violations (${look}, ${width} px)`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 1000 });
      await page.emulateMedia({ colorScheme: look === "dark" ? "dark" : "light" });
      for (const name of ["fade-up", "slide-in", "pop", "stagger-list", "trace"]) {
        await open(page, `/motion/${name}`);
        if (look === "high-contrast") await highContrast(page);
        // Read colours once the preset has played.
        await page.waitForFunction(() =>
          document
            .getAnimations()
            .every(
              (animation) =>
                animation.playState !== "running" ||
                animation.effect?.getComputedTiming().iterations === Number.POSITIVE_INFINITY,
            ),
        );
        // A spring runs in script, outside getAnimations: wait until the subject is fully shown.
        await page.waitForFunction(() => {
          const subject = document.querySelector("[data-testid=playground-subject]");
          if (!subject) return false;
          return [subject, ...subject.querySelectorAll("*")].every(
            (element) => getComputedStyle(element).opacity === "1",
          );
        });
        const results = await new AxeBuilder({ page }).analyze();
        expect(results.violations, name).toEqual([]);
      }
    });
  }
}
