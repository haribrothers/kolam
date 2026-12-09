import { expect, type Page, test } from "@playwright/test";

async function open(page: Page, path: string) {
  await page.goto(path);
  await expect(page.locator("[data-testid=preset-playground][data-ready]")).toBeVisible();
}

const block = (page: Page, language: "tsx" | "css") =>
  page.locator(`[data-slot=playground-code-block][data-language=${language}]`);
const panel = (page: Page) => page.getByTestId("customise-panel");
const easing = (page: Page) => panel(page).getByRole("radiogroup", { name: "Easing" });
const query = (page: Page) => new URL(page.url()).search;

async function setSlider(page: Page, name: string, from: number, to: number, step = 20) {
  const slider = panel(page).getByRole("slider", { name });
  await slider.focus();
  await page.keyboard.press("Home");
  for (let value = from; value < to; value += step) await page.keyboard.press("ArrowRight");
}

/** A colour as the page resolves a CSS variable. */
const colourOf = (page: Page, variable: string) =>
  page.evaluate((name) => {
    const probe = document.createElement("i");
    probe.style.color = `var(${name})`;
    document.body.append(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  }, variable);

test.describe("US-MOT-08 Copy a preset's code", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test("fade-up at 320 ms with enter: the JSX and the CSS-only form, coloured on the code surface", async ({
    page,
  }) => {
    await open(page, "/motion/fade-up");
    await expect(block(page, "tsx")).toContainText('<Motion preset="fade-up">');
    await setSlider(page, "Duration", 80, 320);
    await expect(block(page, "tsx")).toContainText('import { Motion } from "@/components/motion"');
    await expect(block(page, "tsx")).toContainText('<Motion preset="fade-up" duration={320}>');
    await expect(block(page, "tsx")).toContainText('<Toast title="Theme published" />');
    await expect(block(page, "css")).toContainText("/* CSS only */");
    await expect(block(page, "css")).toContainText(
      ".toast { animation: k-fade-up 320ms var(--ease-enter); }",
    );
    expect(query(page)).toBe("?duration=320");

    // The panel sits on the code surface, and the code takes the syntax colours.
    const panelBackground = await page
      .getByTestId("code-panel")
      .evaluate((element) => getComputedStyle(element).backgroundColor);
    expect(panelBackground).toBe(await colourOf(page, "--code-surface"));
    const keyword = await colourOf(page, "--code-keyword");
    await expect
      .poll(() =>
        block(page, "tsx")
          .locator("[data-slot=code-block-text] span")
          .evaluateAll((spans) => spans.map((span) => getComputedStyle(span).color)),
      )
      .toContain(keyword);
    await expect
      .poll(() =>
        block(page, "css")
          .locator("[data-slot=code-block-text] span")
          .evaluateAll((spans) => new Set(spans.map((span) => getComputedStyle(span).color)).size),
      )
      .toBeGreaterThan(1);
  });

  test('writes ease="standard", delay={100} and a stagger only once they differ', async ({
    page,
  }) => {
    await open(page, "/motion/fade-up");
    await easing(page).getByRole("radio", { name: "standard" }).click();
    await expect(block(page, "tsx")).toContainText('<Motion preset="fade-up" ease="standard">');
    await expect(block(page, "css")).toContainText("var(--ease-standard)");
    await easing(page).getByRole("radio", { name: "linear" }).click();
    await expect(block(page, "css")).toContainText("var(--duration-base) linear;");
    await easing(page).getByRole("radio", { name: "enter" }).click();
    await expect(block(page, "tsx")).toContainText('<Motion preset="fade-up">');

    await setSlider(page, "Delay", 0, 100);
    await expect(block(page, "tsx")).toContainText('<Motion preset="fade-up" delay={100}>');
    await expect(block(page, "css")).toContainText("var(--ease-enter) 100ms;");
    expect(query(page)).toBe("?delay=100");

    await open(page, "/motion/stagger-list");
    await expect(block(page, "tsx")).toContainText('<MotionList preset="stagger-list">');
    await setSlider(page, "Stagger", 20, 60, 10);
    await expect(block(page, "tsx")).toContainText(
      '<MotionList preset="stagger-list" stagger={60}>',
    );
    await expect(block(page, "tsx")).toContainText("<Row key={row.id} {...row} />");
    await expect(block(page, "css")).toContainText("calc(60ms * min(var(--index), 7))");
    expect(query(page)).toBe("?stagger=60");
  });

  test("the share comment shows the page's address with only the changed values", async ({
    page,
  }) => {
    await open(page, "/motion/fade-up?duration=320&ease=standard");
    const comment = page.getByTestId("share-comment");
    await expect(comment).toContainText("Only changed values are written. Share this setup:");
    await expect(comment).toContainText("/motion/fade-up?duration=320&ease=standard");
    await panel(page).getByRole("button", { name: "Reset" }).click();
    await expect(comment).toHaveText(/\/motion\/fade-up$/);
  });

  test('"Copy code" puts both blocks on the clipboard and shows "Copied" for 2 seconds', async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await open(page, "/motion/fade-up?duration=320");
    const codePanel = page.getByTestId("code-panel");
    await codePanel.getByRole("button", { name: "Copy code" }).click();
    const copied = codePanel.getByRole("button", { name: "Copied" });
    await expect(copied).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      [
        'import { Motion } from "@/components/motion"',
        "",
        '<Motion preset="fade-up" duration={320}>',
        '  <Toast title="Theme published" />',
        "</Motion>",
        "",
        "/* CSS only */",
        ".toast { animation: k-fade-up 320ms var(--ease-enter); }",
      ].join("\n"),
    );
    await page.waitForTimeout(1_500);
    await expect(copied).toBeVisible();
    await expect(codePanel.getByRole("button", { name: "Copy code" })).toBeVisible({
      timeout: 1_500,
    });
  });
});
