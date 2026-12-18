import { expect, type Locator, type Page, test } from "@playwright/test";
import { onCode, openAnimation, showView } from "./support/animation-playground";

const open = openAnimation;

/** Opens the Code tab in one of its two forms and runs some checks on the block. */
const onBlock = (page: Page, form: "JSX" | "CSS", check: (block: Locator) => Promise<void>) =>
  onCode(page, async (panel) => {
    await panel.getByRole("radio", { name: form }).click();
    await check(panel.getByTestId("playground-code"));
  });
/** Checks what one form of the code says. */
const says = (page: Page, form: "JSX" | "CSS", ...texts: string[]) =>
  onBlock(page, form, async (block) => {
    for (const text of texts) await expect(block).toContainText(text);
  });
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
    await says(page, "JSX", '<Motion preset="fade-up">');
    await setSlider(page, "Duration", 80, 320);
    await says(page, "JSX", 'import { Motion } from "@/components/motion"');
    await says(page, "JSX", '<Motion preset="fade-up" duration={320}>');
    await says(page, "JSX", '<Toast title="Theme published" />');
    await says(page, "CSS", "/* CSS only */");
    await says(page, "CSS", ".toast { animation: k-fade-up 320ms var(--ease-enter); }");
    expect(query(page)).toBe("?duration=320");

    // The code sits on the code surface, and takes the syntax colours.
    const keyword = await colourOf(page, "--code-keyword");
    const surface = await colourOf(page, "--code-surface");
    const colours = (block: Locator) =>
      block
        .locator("[data-slot=code-block-text] span")
        .evaluateAll((spans) => spans.map((span) => getComputedStyle(span).color));
    await onBlock(page, "JSX", async (block) => {
      expect(
        await page
          .getByTestId("code-scroll")
          .evaluate((element) => getComputedStyle(element).backgroundColor),
      ).toBe(surface);
      await expect.poll(() => colours(block)).toContain(keyword);
    });
    await onBlock(page, "CSS", async (block) => {
      await expect.poll(async () => new Set(await colours(block)).size).toBeGreaterThan(1);
    });
  });

  test('writes ease="standard", delay={100} and a stagger only once they differ', async ({
    page,
  }) => {
    await open(page, "/motion/fade-up");
    await easing(page).getByRole("radio", { name: "standard" }).click();
    await says(page, "JSX", '<Motion preset="fade-up" ease="standard">');
    await says(page, "CSS", "var(--ease-standard)");
    await easing(page).getByRole("radio", { name: "linear" }).click();
    await says(page, "CSS", "var(--duration-base) linear;");
    await easing(page).getByRole("radio", { name: "enter" }).click();
    await says(page, "JSX", '<Motion preset="fade-up">');

    await setSlider(page, "Delay", 0, 100);
    await says(page, "JSX", '<Motion preset="fade-up" delay={100}>');
    await says(page, "CSS", "var(--ease-enter) 100ms;");
    expect(query(page)).toBe("?delay=100");

    await open(page, "/motion/stagger-list");
    await says(page, "JSX", '<MotionList preset="stagger-list">');
    await setSlider(page, "Stagger", 20, 60, 10);
    await says(page, "JSX", '<MotionList preset="stagger-list" stagger={60}>');
    await says(page, "JSX", "<Row key={row.id} {...row} />");
    await says(page, "CSS", "calc(60ms * min(var(--index), 7))");
    expect(query(page)).toBe("?stagger=60");
  });

  test("the share comment shows the page's address with only the changed values", async ({
    page,
  }) => {
    await open(page, "/motion/fade-up?duration=320&ease=standard");
    await onCode(page, async (code) => {
      const comment = code.getByTestId("share-comment");
      await expect(comment).toContainText("Only changed values are written. Share this setup:");
      await expect(comment).toContainText("/motion/fade-up?duration=320&ease=standard");
    });
    await panel(page).getByRole("button", { name: "Reset" }).click();
    await onCode(page, (code) =>
      expect(code.getByTestId("share-comment")).toHaveText(/\/motion\/fade-up$/),
    );
  });

  test('"Copy code" puts the form on show on the clipboard and shows "Copied" for 2 seconds', async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await open(page, "/motion/fade-up?duration=320");
    await showView(page, "Code");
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
      ].join("\n"),
    );
    await page.waitForTimeout(1_500);
    await expect(copied).toBeVisible();
    await expect(codePanel.getByRole("button", { name: "Copy code" })).toBeVisible({
      timeout: 1_500,
    });

    await codePanel.getByRole("radio", { name: "CSS" }).click();
    await codePanel.getByRole("button", { name: "Copy code" }).click();
    await expect(copied).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      ["/* CSS only */", ".toast { animation: k-fade-up 320ms var(--ease-enter); }"].join("\n"),
    );
  });
});
