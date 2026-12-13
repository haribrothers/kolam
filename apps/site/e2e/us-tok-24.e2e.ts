import { expect, type Page, test } from "@playwright/test";

// The Type page's stage: the specimen, the 14-row type scale and the real screens, all in the
// picked fonts through the three variables on the stage, while the site around keeps Geist.

const controls = (page: Page) => page.getByRole("complementary", { name: "Type controls" });

async function open(page: Page, path = "/type") {
  await page.goto(path);
  await expect(controls(page).getByRole("combobox", { name: "Named pairing" })).toBeEnabled();
  await page.waitForLoadState("networkidle");
}

/** The first family named in an element's computed font-family. */
const family = (page: Page, selector: string) =>
  page
    .locator(selector)
    .first()
    .evaluate((element) =>
      getComputedStyle(element).fontFamily.split(",")[0]?.trim().replaceAll('"', ""),
    );

test.describe("US-TOK-24 see a pairing on the type scale and on real screens", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("the specimen shows the pairing name, a headline and one column per role", async ({
    page,
  }) => {
    await open(page, "/type?pairing=editorial");
    const specimen = page.getByTestId("type-specimen");
    await expect(specimen).toContainText("Editorial");
    await expect(specimen).toContainText("Soft serif headings over a very readable sans.");
    for (const [role, variable, name, pkg] of [
      ["heading", "--font-heading", "Fraunces", "@fontsource-variable/fraunces"],
      ["body", "--font-sans", "Inter", "@fontsource-variable/inter"],
      ["code", "--font-mono", "JetBrains Mono", "@fontsource-variable/jetbrains-mono"],
    ] as const) {
      const column = specimen.locator(`[data-role="${role}"]`);
      await expect(column).toContainText(variable);
      await expect(column).toContainText(name);
      await expect(column).toContainText(pkg);
      await expect(column).toContainText("Latin");
      await expect(column).toContainText("Variable");
    }
    expect(await family(page, '[data-testid="type-specimen"] h2')).toBe("Fraunces Variable");
    // The site's own heading keeps Geist.
    expect(await family(page, "h1")).toBe("Geist Variable");
  });

  test("marks the Hindi and Tamil lines fallback where a Noto font steps in", async ({ page }) => {
    await open(page);
    const line = (script: string) =>
      page.getByTestId("type-specimen").locator(`[data-script="${script}"]`);
    await expect(line("Latin").getByTestId("script-font")).toHaveText("Geist");
    await expect(line("Devanagari").getByTestId("script-font")).toHaveText("Noto Sans Devanagari");
    await expect(line("Devanagari")).toContainText("fallback");
    await expect(line("Tamil").getByTestId("script-font")).toHaveText("Noto Sans Tamil");
    await open(page, "/type?pairing=devanagari");
    await expect(line("Devanagari").getByTestId("script-font")).toHaveText("Mukta");
    await expect(line("Devanagari")).not.toContainText("fallback");
  });

  test("lists the 14 type tokens with size, line height, weight, role and a sample in its font", async ({
    page,
  }) => {
    await open(page, "/type?pairing=editorial");
    const rows = page.getByTestId("type-scale").locator("tbody tr");
    await expect(rows).toHaveCount(14);
    await expect(rows.locator("th")).toHaveText([
      ".display-xl",
      ".display",
      ".h1",
      ".h2",
      ".h3",
      ".h4",
      ".lead",
      ".body",
      ".ui",
      ".ui-strong",
      ".small",
      ".caption",
      ".overline",
      ".code",
    ]);
    await expect(rows.first()).toContainText("60 / 1.04 · 600");
    await expect(rows.first()).toContainText("Heading");
    await expect(rows.nth(6)).toContainText("Body");
    await expect(rows.last()).toContainText("Code");
    expect(await family(page, '[data-token="display-xl"] td:last-child')).toBe("Fraunces Variable");
    expect(await family(page, '[data-token="body"] td:last-child')).toBe("Inter Variable");
    expect(await family(page, '[data-token="code"] td:last-child')).toBe("JetBrains Mono Variable");
  });

  test("puts the pairing on real Kolam components, with table numbers in the code font", async ({
    page,
  }) => {
    await open(page, "/type?pairing=editorial");
    const screens = page.getByTestId("type-screens");
    for (const name of ["card", "form", "table", "article"]) {
      await expect(screens.locator(`[data-screen="${name}"]`)).toBeVisible();
    }
    await expect(screens.getByRole("textbox", { name: "Work email" })).toBeVisible();
    await expect(screens.getByRole("button", { name: "Book visit" })).toBeVisible();
    expect(await family(page, '[data-screen="table"] [data-amount]')).toBe(
      "JetBrains Mono Variable",
    );
    expect(await family(page, '[data-screen="article"] h3')).toBe("Fraunces Variable");
    expect(await family(page, '[data-screen="form"] label')).toBe("Inter Variable");
  });

  test("gives Devanagari and Tamil text letter-spacing 0 and a line height of at least 1.4", async ({
    page,
  }) => {
    for (const sample of ["hi", "ta"]) {
      await open(page, `/type?sample=${sample}`);
      const styles = await page
        .locator(`[data-type-stage] [lang="${sample}"]`)
        .evaluateAll((elements) =>
          elements.map((element) => {
            const style = getComputedStyle(element);
            const size = Number.parseFloat(style.fontSize);
            const line = Number.parseFloat(style.lineHeight);
            return { spacing: style.letterSpacing, ratio: line / size };
          }),
        );
      expect(styles.length).toBeGreaterThan(10);
      for (const style of styles) {
        expect(["0px", "normal"]).toContain(style.spacing);
        expect(style.ratio).toBeGreaterThanOrEqual(1.39);
      }
    }
  });

  test("reads the dark tokens in dark mode", async ({ page }) => {
    await open(page, "/type?mode=dark");
    const colours = await page
      .getByTestId("type-specimen")
      .evaluate((element) => getComputedStyle(element).backgroundColor);
    const light = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(colours).not.toBe(light);
  });
});
