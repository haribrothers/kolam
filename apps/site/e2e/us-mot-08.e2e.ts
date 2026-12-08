import { expect, type Page, test } from "@playwright/test";

async function open(page: Page) {
  await page.goto("/motion/playground");
  await expect(page.locator("[data-ready]")).toBeVisible();
}

const block = (page: Page, language: "tsx" | "css") =>
  page.locator(`[data-slot=playground-code][data-language=${language}]`);

async function setDuration(page: Page, ms: number) {
  const slider = page.getByRole("slider", { name: "Duration" });
  await slider.focus();
  await page.keyboard.press("Home");
  for (let value = 80; value < ms; value += 20) await page.keyboard.press("ArrowRight");
  await expect(page.getByTestId("duration-label")).toHaveText(`${ms} ms`);
}

test.describe("US-MOT-08", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test("fade-up at 320 ms with enter: the JSX and the tokens-only CSS", async ({ page }) => {
    await open(page);
    await expect(block(page, "tsx")).toContainText('<Motion preset="fade-up">');
    await setDuration(page, 320);
    await expect(block(page, "tsx")).toContainText('<Motion preset="fade-up" duration={320}>');
    await expect(block(page, "tsx")).toContainText('<Toast title="Theme published" />');
    await expect(block(page, "css")).toContainText(
      ".toast { animation: k-fade-up 320ms var(--ease-enter); }",
    );
    // The code panel sits on the code surface.
    const panel = page.getByTestId("code-panel");
    const [surface, codeSurface] = await panel.evaluate((element) => {
      const probe = document.createElement("i");
      probe.style.color = "var(--code-surface)";
      document.body.append(probe);
      const color = getComputedStyle(probe).color;
      probe.remove();
      return [getComputedStyle(element).backgroundColor, color];
    });
    expect(surface).toBe(codeSurface);
  });

  test('picking "standard" adds ease="standard"; back at the default it goes again', async ({
    page,
  }) => {
    await open(page);
    const easing = page.getByRole("radiogroup", { name: "Easing" });
    await easing.getByRole("radio", { name: "standard" }).click();
    await expect(block(page, "tsx")).toContainText('<Motion preset="fade-up" ease="standard">');
    await expect(block(page, "css")).toContainText("var(--ease-standard)");
    await easing.getByRole("radio", { name: "linear" }).click();
    await expect(block(page, "css")).toContainText("var(--duration-base) linear;");
    await easing.getByRole("radio", { name: "enter" }).click();
    await expect(block(page, "tsx")).toContainText('<Motion preset="fade-up">');
  });

  test("the preset name in both blocks follows the selected radio", async ({ page }) => {
    await open(page);
    await page.getByRole("radio", { name: "blur-in", exact: true }).click();
    await expect(block(page, "tsx")).toContainText('preset="blur-in"');
    await expect(block(page, "css")).toContainText("k-blur-in");
    await page.getByRole("radio", { name: "fade-out", exact: true }).click();
    await expect(block(page, "tsx")).toContainText('preset="fade-out"');
    await expect(block(page, "css")).toContainText("k-fade-out");
  });

  test('"Copy code" puts both blocks on the clipboard and shows "Copied" for 2 seconds', async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await open(page);
    await setDuration(page, 320);
    const button = page.getByRole("button", { name: "Copy code" });
    await button.click();
    const copied = page.getByRole("button", { name: "Copied" });
    await expect(copied).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      [
        'import { Motion } from "@kolamui/motion"',
        "",
        '<Motion preset="fade-up" duration={320}>',
        '  <Toast title="Theme published" />',
        "</Motion>",
        "",
        ".toast { animation: k-fade-up 320ms var(--ease-enter); }",
        "",
      ].join("\n"),
    );
    await page.waitForTimeout(1_500);
    await expect(copied).toBeVisible();
    await expect(page.getByRole("button", { name: "Copy code" })).toBeVisible({ timeout: 1_500 });
  });
});
