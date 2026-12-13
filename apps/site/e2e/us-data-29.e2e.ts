import { expect, type Locator, type Page, test } from "@playwright/test";

const cards = (page: Page) => page.locator("[data-slot=chart-example]");
const area = (card: Locator) => card.locator(".recharts-area-area").first();
const chips = (page: Page) => page.getByRole("navigation", { name: "Chart types" });

async function openGallery(page: Page) {
  await page.goto("/data/charts");
  await expect(page.getByRole("heading", { level: 1, name: "Charts" })).toBeVisible();
  await page.waitForLoadState("networkidle");
}

/** How many cards share the first card's row. */
async function perRow(page: Page, from: number): Promise<number> {
  const tops = await cards(page).evaluateAll((all) =>
    all.map((card) => Math.round(card.getBoundingClientRect().top)),
  );
  return tops.filter((top) => top === tops[from]).length;
}

test.describe("US-DATA-29 Browse chart examples on the Charts page", () => {
  test.use({ viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce" });

  test("names npx kolamui add in the lead, and marks the Charts tab and the Data menu current", async ({
    page,
  }) => {
    await openGallery(page);
    await expect(page.locator("main")).toContainText("npx kolamui add chart-<name>");
    const tabs = page.getByRole("tablist", { name: "Data pages" });
    await expect(tabs.getByRole("tab", { name: "Charts" })).toHaveAttribute("aria-current", "page");
    await expect(tabs.getByRole("tab", { name: "Tables" })).toHaveAttribute("href", "/data/tables");
  });

  test("shows 31 examples in seven sections, each counted, with radar and radial marked new", async ({
    page,
  }) => {
    await openGallery(page);
    await expect(cards(page)).toHaveCount(31);
    const sections = page.locator("section[aria-labelledby]");
    await expect(sections).toHaveCount(7);
    for (const [id, title, count] of [
      ["area", "Area", 5],
      ["bar", "Bar", 6],
      ["line", "Line", 5],
      ["donut", "Donut & pie", 6],
      ["radar", "Radar", 3],
      ["radial", "Radial", 3],
      ["kpi", "KPI", 3],
    ] as const) {
      const section = page.locator(`section#${id}`);
      await expect(section.getByRole("heading", { level: 2 })).toContainText(title);
      await expect(section.locator("[data-slot=chart-example]")).toHaveCount(count);
      await expect(
        chips(page).getByRole("link", { name: new RegExp(`^${title}`) }),
      ).toHaveAttribute("href", `#${id}`);
    }
    await expect(page.locator("section#radar").getByText("New type")).toBeVisible();
    await expect(page.locator("section#radial").getByText("New type")).toBeVisible();
    await expect(page.locator("section#area").getByText("New type")).toHaveCount(0);
  });

  test("gives each card a title, an install command and a Copy code button", async ({ page }) => {
    await openGallery(page);
    const card = page.locator("#chart-radar-default");
    // A card further down shows its chart as it nears the window.
    await card.scrollIntoViewIfNeeded();
    await expect(card.getByRole("heading", { level: 3 })).toHaveText("Radar");
    await expect(card.getByText("npx kolamui add chart-radar-default")).toBeVisible();
    await expect(card.getByRole("button", { name: "Copy code" })).toBeVisible();
    // A wide card labels the button; a narrow one names it for screen readers only.
    const wide = page.locator("#chart-area-interactive");
    await expect(wide.getByRole("button", { name: "Copy code" })).toHaveText("Copy code");
    await expect(card.getByRole("button", { name: "Copy code" })).toHaveText("");
  });

  test("marks the chip of the section in view and jumps to a section by its chip", async ({
    page,
  }) => {
    await openGallery(page);
    await expect(chips(page).getByRole("link", { name: /^All/ })).toHaveAttribute(
      "aria-current",
      "true",
    );
    await chips(page)
      .getByRole("link", { name: /^Radar/ })
      .click();
    await expect(page).toHaveURL(/#radar$/);
    await expect(chips(page).getByRole("link", { name: /^Radar/ })).toHaveAttribute(
      "aria-current",
      "true",
    );
    await expect(chips(page).getByRole("link", { name: /^All/ })).toHaveAttribute(
      "aria-current",
      "false",
    );
    // The chips stay in view while the page scrolls.
    await expect(chips(page)).toBeInViewport();
  });

  test("switches every chart between gradient and solid fills", async ({ page }) => {
    await openGallery(page);
    const root = page.locator("[data-chart-fill-style]");
    await expect(root).toHaveAttribute("data-chart-fill-style", "gradient");
    await page.getByRole("radio", { name: "Solid" }).click();
    await expect(root).toHaveAttribute("data-chart-fill-style", "solid");
    const card = page.locator("#chart-area-default");
    await card.scrollIntoViewIfNeeded();
    await expect(area(card)).not.toHaveAttribute("fill", /^url\(/);
    await page.getByRole("radio", { name: "Gradient" }).click();
    await expect(area(card)).toHaveAttribute("fill", /^url\(/);
    // The choice holds for the visit.
    await page.getByRole("radio", { name: "Solid" }).click();
    await page.reload();
    await expect(root).toHaveAttribute("data-chart-fill-style", "solid");
  });

  test("copies the install command and the card's code, and says so", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await openGallery(page);
    const card = page.locator("#chart-donut-total");
    await card.scrollIntoViewIfNeeded();
    await card
      .getByRole("button", { name: "Copy the command npx kolamui add chart-donut-total" })
      .click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      "npx kolamui add chart-donut-total",
    );
    await expect(card.getByRole("status").first()).toHaveText("Copied the command");
    await card.getByRole("button", { name: "Copy code" }).click();
    // The code loads before it is copied.
    await expect(card.getByRole("status").last()).toHaveText("Copied the code");
    const code = await page.evaluate(() => navigator.clipboard.readText());
    expect(code).toContain("export function ChartDonutTotal");
    expect(code).toContain('from "@/components/ui/chart"');
    expect(code).not.toContain("../../src/");
  });

  test("lays the cards out three, two and one to a row, the interactive ones two wide", async ({
    page,
  }) => {
    await openGallery(page);
    // The first row holds the wide interactive card and one more.
    expect(await perRow(page, 0)).toBe(2);
    expect(await perRow(page, 2)).toBe(3);
    const wide = await page.locator("#chart-area-interactive").boundingBox();
    const narrow = await page.locator("#chart-area-default").boundingBox();
    expect(wide && narrow && wide.width > narrow.width * 1.8).toBe(true);
    await page.setViewportSize({ width: 900, height: 1000 });
    expect(await perRow(page, 2)).toBe(2);
    await page.setViewportSize({ width: 390, height: 900 });
    expect(await perRow(page, 0)).toBe(1);
    // No sideways scrolling on a phone.
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      390,
    );
  });

  test("has no 404 for the page and draws its charts in dark mode", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    const response = await page.goto("/data/charts");
    expect(response?.status()).toBe(200);
    const card = page.locator("#chart-bar-default");
    await card.scrollIntoViewIfNeeded();
    await expect(card.locator(".recharts-bar-rectangle").first()).toBeVisible();
  });
});
