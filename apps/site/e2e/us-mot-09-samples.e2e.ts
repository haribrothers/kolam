import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

async function open(page: Page, path: string) {
  await page.goto(path);
  await expect(page.locator("[data-testid=effect-playground][data-ready]")).toBeVisible();
}

const panel = (page: Page) => page.getByTestId("customise-panel");
const code = (page: Page) => page.getByTestId("playground-code");
const stage = (page: Page) => page.getByTestId("playground-stage");
const sample = (page: Page) =>
  page.getByTestId("stage-sample").getByRole("radio", { exact: true, name: "Images" });
const query = (page: Page) => new URL(page.url()).search;

/** The computed colour a token resolves to on the stage. */
const token = (page: Page, name: string) =>
  stage(page).evaluate((element, name) => {
    const probe = document.createElement("i");
    probe.style.color = `var(${name})`;
    element.append(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  }, name);

test.describe("US-MOT-09 The effects show real sample content and tune their look", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test("the marquee's stage switches between made-up logos and sample photos, and its code follows", async ({
    page,
  }) => {
    await open(page, "/effects/marquee");
    const group = page.getByRole("radiogroup", { name: "Sample content" });
    await expect(group.getByRole("radio", { name: "Logos" })).toBeChecked();
    // A switch on the stage, not a control in Customise.
    await expect(panel(page).getByText("Sample content")).toHaveCount(0);
    const marquee = stage(page).locator("[data-slot=marquee]");
    await expect(marquee.getByText("Saffron Cafe").first()).toBeVisible();
    await expect(marquee.getByText("Indigo Labs").first()).toBeVisible();
    await expect(code(page)).toContainText("const logos = [");
    await expect(code(page)).toContainText("{logos.map((logo) => (");
    await expect(code(page)).toContainText('<Marquee label="Customer logos">');

    await sample(page).click();
    expect(query(page)).toBe("?sample=images");
    const photo = marquee.locator("img").first();
    await expect(photo).toBeVisible();
    await expect(photo).toHaveAttribute("alt", "Mountains at dawn");
    await expect(photo).toHaveAttribute("loading", "lazy");
    await expect(photo).toHaveAttribute("width", "480");
    await expect(photo).toHaveAttribute("height", "480");
    expect(await photo.evaluate((image) => getComputedStyle(image).objectFit)).toBe("cover");
    await expect
      .poll(() => photo.evaluate((image: HTMLImageElement) => image.naturalWidth))
      .toBe(480);
    await expect(marquee.getByText("Saffron Cafe")).toHaveCount(0);
    await expect(code(page)).toContainText("const images = [");
    await expect(code(page)).toContainText("{images.map((image) => (");
    await expect(code(page)).toContainText('<Marquee label="Photos">');
    await expect(code(page)).not.toContainText("logos");

    // Reset sets the props back and keeps the sample.
    await panel(page).getByRole("radio", { name: "Fast" }).click();
    await expect(code(page)).toContainText('<Marquee label="Photos" speed="fast">');
    await panel(page).getByRole("button", { name: "Reset" }).click();
    await expect(code(page)).toContainText('<Marquee label="Photos">');
    await expect(sample(page)).toBeChecked();

    await group.getByRole("radio", { name: "Logos" }).click();
    expect(query(page)).toBe("");
    await expect(code(page)).toContainText("const logos = [");
  });

  test("the marquee opens on its sample photos from the query string", async ({ page }) => {
    await open(page, "/effects/marquee?sample=images&speed=slow");
    await expect(sample(page)).toBeChecked();
    await expect(code(page)).toContainText('<Marquee label="Photos" speed="slow">');
    await expect(stage(page).locator("[data-slot=marquee] img").first()).toBeVisible();
  });

  test("Dot size and Dot colour change the pulli field's dots and its code", async ({ page }) => {
    await open(page, "/backgrounds/pulli-field");
    const field = stage(page).locator("[data-slot=pulli-field]");
    const dot = field.locator("span").first();
    const dotSize = () => dot.evaluate((element) => (element as HTMLElement).offsetWidth);
    await expect.poll(dotSize).toBe(6);
    await expect(code(page)).not.toContainText("dotSize");

    const size = panel(page).getByRole("slider", { name: "Dot size" });
    await size.focus();
    for (let i = 0; i < 4; i++) await page.keyboard.press("ArrowRight");
    await expect(field).toHaveAttribute("style", /--k-dot-size: ?10px/);
    await expect.poll(dotSize).toBe(10);
    await expect(code(page)).toContainText("<PulliField dotSize={10}");

    const swatches = panel(page).getByRole("radiogroup", { name: "Dot colour" }).getByRole("radio");
    expect(
      await swatches.evaluateAll((inputs) =>
        inputs.map((input) => input.getAttribute("aria-label")),
      ),
    ).toEqual([
      "Faint foreground",
      "Muted foreground",
      "Border",
      "Accent",
      "Foreground",
      "Chart 1",
      "Chart 2",
      "Chart 3",
      "Chart 4",
      "Chart 5",
    ]);
    await panel(page)
      .getByRole("radiogroup", { name: "Dot colour" })
      .getByRole("radio", { name: "Muted foreground" })
      .check();
    await expect(field).toHaveAttribute("style", /--k-dot: ?var\(--muted-foreground\)/);
    await expect(code(page)).toContainText('dotSize={10} dotColor="muted-foreground"');
    expect(query(page)).toBe("?dotSize=10&dotColor=muted-foreground");
    // The dots rest in the dot colour between waves.
    const muted = await token(page, "--muted-foreground");
    await expect
      .poll(() => dot.evaluate((element) => getComputedStyle(element).backgroundColor), {
        timeout: 10_000,
      })
      .toBe(muted);
  });

  test('says "Pick a different crest colour to see the waves." while the dots rest in the crest colour', async ({
    page,
  }) => {
    await open(page, "/backgrounds/pulli-field");
    const hint = page.getByTestId("hint-same-colour");
    await expect(hint).toHaveCount(0);
    const dotColour = panel(page).getByRole("radiogroup", { name: "Dot colour" });
    await dotColour.getByRole("radio", { name: "Accent" }).check();
    await expect(hint).toHaveText("Pick a different crest colour to see the waves.");
    await panel(page)
      .getByRole("radiogroup", { name: "Crest colour" })
      .getByRole("radio", { name: "Chart 3" })
      .check();
    await expect(hint).toHaveCount(0);
    await dotColour.getByRole("radio", { name: "Chart 3" }).check();
    await expect(hint).toBeVisible();
  });

  test('no page shows a "[LOGO" placeholder', async ({ page, request }) => {
    for (const path of [
      "/",
      "/effects",
      "/effects/marquee",
      "/effects/marquee?sample=images",
      "/preview/marquee",
    ]) {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      expect(await page.locator("body").textContent(), path).not.toContain("[LOGO");
    }
    for (const path of ["/effects/marquee.md", "/r-staging/marquee.json"]) {
      const response = await request.get(path);
      if (response.ok()) expect(await response.text(), path).not.toContain("[LOGO");
    }
  });

  for (const mode of ["light", "dark"] as const) {
    test(`has no axe violations with the sample photos and the hint showing (${mode})`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: mode });
      await open(page, "/effects/marquee?sample=images");
      await expect(stage(page).locator("[data-slot=marquee] img").first()).toBeVisible();
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

      await open(page, "/backgrounds/pulli-field?dotColor=accent&dotSize=12");
      await expect(page.getByTestId("hint-same-colour")).toBeVisible();
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

      await page.goto("/effects");
      await expect(page.getByTestId("effect-card").first()).toBeVisible();
      await page.getByTestId("effect-card").first().hover();
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    });
  }
});
