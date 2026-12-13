import { expect, type Page, test } from "@playwright/test";

// The Type page: pick a named pairing, shuffle with locks, undo, copy the commands, and keep the
// setup in the address. Every curated font comes from the site itself, loaded when first shown.

const stage = (page: Page) => page.getByTestId("type-stage");
const controls = (page: Page) => page.getByRole("complementary", { name: "Type controls" });

async function open(page: Page, path = "/type") {
  await page.goto(path);
  await expect(page.getByRole("heading", { level: 1, name: "Type" })).toBeVisible();
  // Hydrated once the address has been read.
  await expect(controls(page).getByRole("combobox", { name: "Named pairing" })).toBeEnabled();
  await page.waitForLoadState("networkidle");
}

async function choose(page: Page, combobox: string, option: string | RegExp) {
  await controls(page).getByRole("combobox", { name: combobox }).click();
  await page.getByRole("option", { name: option }).click();
}

test.describe("US-TOK-23 pick or shuffle a font pairing on the Type page", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("shows the heading, lead, docs link and the Styling tabs with Type marked", async ({
    page,
  }) => {
    await open(page);
    await expect(
      page.getByText(/Every font installs from Fontsource and is served by your own app\./),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /Read the docs: type scale, fonts and Indian scripts/ }),
    ).toHaveAttribute("href", "/docs/typography");
    const tabs = page.getByRole("tablist", { name: "Styling pages" });
    await expect(tabs.getByRole("tab")).toHaveText(["Themes", "Looks", "Type"]);
    await expect(tabs.getByRole("tab", { name: "Type" })).toHaveAttribute("aria-current", "page");
  });

  test("offers the 12 pairings with Kolam selected, and the curated fonts for each role", async ({
    page,
  }) => {
    await open(page);
    const pairing = controls(page).getByRole("combobox", { name: "Named pairing" });
    await expect(pairing).toHaveText(/Kolam \(default\)/);
    await pairing.click();
    await expect(page.getByRole("option")).toHaveText([
      /^Kolam \(default\)/,
      /^Editorial/,
      /^Plex/,
      /^Source/,
      /^Gazette/,
      /^Newsroom/,
      /^Grotesk/,
      /^Product/,
      /^Reader/,
      /^Friendly/,
      /^Devanagari/,
      /^Tamil/,
    ]);
    await page.keyboard.press("Escape");
    await expect(controls(page).getByRole("combobox", { name: "Heading" })).toHaveText(/Geist/);
    await expect(controls(page).getByRole("combobox", { name: "Code" })).toHaveText(/Geist Mono/);
    await expect(controls(page).getByTestId("body-meta")).toHaveText("Latin +1 · Variable");
    await expect(controls(page).getByRole("button", { name: /Shuffle/ })).toHaveAttribute(
      "aria-keyshortcuts",
      "S",
    );
    await controls(page).getByRole("combobox", { name: "Code" }).click();
    await expect(page.getByRole("option")).toHaveCount(7);
    await expect(page.getByRole("option", { name: /JetBrains Mono/ })).toContainText("Variable");
    await expect(page.getByRole("option", { name: /IBM Plex Mono/ })).toContainText("2 weights");
  });

  test("shuffles the unlocked roles with S, says what it picked, and undoes with ⌘Z / Ctrl Z", async ({
    page,
  }) => {
    await open(page);
    await controls(page).getByRole("button", { name: "Lock the body font" }).click();
    await expect(
      controls(page).getByRole("button", { name: "Lock the body font" }),
    ).toHaveAttribute("aria-pressed", "true");
    await page.locator("body").click({ position: { x: 5, y: 300 } });
    await page.keyboard.press("s");
    const notice = page.getByTestId("type-notice");
    await expect(notice).toContainText(/^Shuffled to .+, Geist and .+\. Body was locked\./);
    await expect(controls(page).getByRole("combobox", { name: "Body" })).toHaveText(/^Geist/);
    await expect(controls(page).getByRole("combobox", { name: "Heading" })).not.toHaveText(
      /^Geist$/,
    );
    await expect(controls(page).getByRole("combobox", { name: "Code" })).not.toHaveText(
      /^Geist Mono$/,
    );
    await page.keyboard.press("ControlOrMeta+z");
    await expect(notice).toHaveCount(0);
    await expect(controls(page).getByRole("combobox", { name: "Named pairing" })).toHaveText(
      /Kolam/,
    );
    // The button shuffles too, and its notice has an Undo button.
    await controls(page)
      .getByRole("button", { name: /Shuffle/ })
      .click();
    await expect(notice).toContainText("Shuffled to");
    await notice.getByRole("button", { name: /Undo/ }).click();
    await expect(page).toHaveURL(/\/type$/);
  });

  test("shows the Apply commands for the pairing and records it in the address", async ({
    page,
  }) => {
    await open(page);
    const apply = controls(page).getByRole("region", { name: "Apply" });
    await expect(apply.locator("code").first()).toHaveText(
      "npx kolamui theme set font=geist/geist/geist-mono",
    );
    await choose(page, "Named pairing", /^Editorial/);
    await expect(apply.locator('[data-slot="copy-command"] code')).toHaveText([
      "npx kolamui theme set font=fraunces/inter/jetbrains-mono",
      "npx kolamui init --font fraunces/inter/jetbrains-mono",
    ]);
    await expect(apply.getByTestId("installs")).toHaveText(
      "Installs @fontsource-variable/fraunces, @fontsource-variable/inter and @fontsource-variable/jetbrains-mono and writes --font-heading, --font-sans and --font-mono.",
    );
    await expect(page).toHaveURL(/\/type\?pairing=editorial$/);
    await choose(page, "Code", /^Fira Code/);
    await expect(page).toHaveURL(/\/type\?font=fraunces\/inter\/fira-code$/);
    await controls(page).getByRole("radio", { name: "हिन्दी" }).click();
    await controls(page).getByRole("radio", { name: "Dark" }).click();
    await expect(page).toHaveURL(/\?font=fraunces\/inter\/fira-code&sample=hi&mode=dark$/);
    await page.reload();
    await expect(controls(page).getByRole("combobox", { name: "Code" })).toHaveText(/Fira Code/);
    await expect(controls(page).getByRole("combobox", { name: "Named pairing" })).toHaveText(
      /Your pairing/,
    );
    await expect(stage(page)).toHaveAttribute("data-mode", "dark");
    await expect(page.getByTestId("type-specimen").getByRole("heading")).toHaveAttribute(
      "lang",
      "hi",
    );
  });

  test("falls back to Kolam's pairing with a notice for a font it doesn't know", async ({
    page,
  }) => {
    await open(page, "/type?font=comic-sans/inter/geist-mono");
    await expect(page.getByTestId("type-notice")).toContainText(
      `Couldn't find "comic-sans" in the curated fonts, so this shows Kolam's pairing.`,
    );
    await expect(controls(page).getByRole("combobox", { name: "Named pairing" })).toHaveText(
      /Kolam/,
    );
  });

  test("serves every curated font from the site itself, each only once it is shown", async ({
    page,
  }) => {
    const fonts: string[] = [];
    page.on("request", (request) => {
      if (["font", "stylesheet"].includes(request.resourceType())) fonts.push(request.url());
    });
    await open(page);
    expect(fonts.length).toBeGreaterThan(0);
    for (const url of fonts) expect(new URL(url).origin, url).toBe(new URL(page.url()).origin);
    expect(fonts.some((url) => url.includes("/type-fonts/fraunces"))).toBe(false);
    await choose(page, "Named pairing", /^Editorial/);
    await page.waitForLoadState("networkidle");
    expect(fonts.some((url) => url.endsWith("/type-fonts/fraunces.css"))).toBe(true);
    expect(fonts.some((url) => /\/type-fonts\/fraunces\/.+\.woff2$/.test(url))).toBe(true);
    for (const url of fonts) expect(new URL(url).origin, url).toBe(new URL(page.url()).origin);
    await expect
      .poll(() => page.evaluate(() => document.fonts.check('600 16px "Fraunces Variable"')))
      .toBe(true);
  });

  test("switches the sample text and mode of the specimen, scale and screens", async ({ page }) => {
    await open(page);
    const headline = page.getByTestId("type-specimen").getByRole("heading");
    await expect(headline).toHaveText("Invoices in every language your customers read");
    await controls(page).getByRole("radio", { name: "தமிழ்" }).click();
    await expect(headline).toHaveText("உங்கள் வாடிக்கையாளர்களின் மொழியில் விலைப்பட்டியல்");
    await expect(page.locator('[data-token="h1"] td[lang="ta"]')).toBeVisible();
    await controls(page).getByRole("radio", { name: "Dark" }).click();
    await expect(stage(page)).toHaveAttribute("data-mode", "dark");
  });
});

test.describe("US-TOK-23 the Type page on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("puts the Pairing card above the stage and docks the Apply command at the foot", async ({
    page,
  }) => {
    await open(page);
    const rail = await controls(page).getByRole("region", { name: "Pairing" }).boundingBox();
    const specimen = await page.getByTestId("type-specimen").boundingBox();
    expect(rail && specimen && rail.y < specimen.y).toBe(true);
    await expect(controls(page).getByRole("region", { name: "Apply" })).toBeHidden();
    const dock = page.getByTestId("type-dock");
    await expect(dock).toBeVisible();
    await expect(dock.locator("code").first()).toHaveText(
      "npx kolamui theme set font=geist/geist/geist-mono",
    );
    const box = await dock.boundingBox();
    expect(box && Math.round(box.y + box.height)).toBe(844);
  });
});
