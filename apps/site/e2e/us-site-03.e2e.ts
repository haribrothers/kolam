import { expect, type Page, test } from "@playwright/test";
import { hydrated, setTabHidden } from "./support/home-motion";

const section = (page: Page) => page.locator("section[aria-labelledby=pieces-title]");
const grid = (page: Page) => page.locator("[data-slot=components-bento]");
const tile = (page: Page, id: string) => page.locator(`[data-slot=bento-tile][data-tile=${id}]`);
const picture = (page: Page, id: string) => tile(page, id).locator("[data-slot=tile-picture]");

const tiles = [
  { id: "table", title: "A data table with the hard parts done.", href: "data-table" },
  { id: "palette", title: "Command palette.", href: "command-palette" },
  { id: "date", title: "Date range picker.", href: "date-range-picker" },
  { id: "chart", title: "Charts, number first.", href: "chart" },
  { id: "form", title: "Fields that float their label.", href: "field" },
  { id: "chat", title: "Chat that shows its work.", href: "prompt-input" },
];

/** Brings a tile into view so its loop starts. */
async function watch(page: Page, id: string) {
  await tile(page, id).scrollIntoViewIfNeeded();
  await expect(tile(page, id)).toHaveAttribute("data-playing", "");
}

test.describe("US-SITE-03 components bento", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("shows the heading, the lead and Browse components linking to the index", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(section(page)).toContainText("Components");
    await expect(section(page).getByRole("heading", { level: 2 })).toHaveText(
      "Pieces that already work.",
    );
    await expect(section(page)).toContainText(
      "Every piece handles the keyboard, the edge cases and the phone, so your app starts from the hard parts done.",
    );
    await expect(section(page).getByRole("link", { name: "Browse components" })).toHaveAttribute(
      "href",
      "/docs/components",
    );
  });

  test("lays six captioned tiles on a twelve-column grid in rows of 470, 440 and 420 px", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(grid(page).locator("[data-slot=bento-tile]")).toHaveCount(6);
    for (const item of tiles) await expect(tile(page, item.id)).toContainText(item.title);
    const box = async (id: string) =>
      (await tile(page, id).boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 };
    const table = await box("table");
    const palette = await box("palette");
    expect(table.height).toBeCloseTo(470, 0);
    expect(table.width / (table.width + palette.width + 16)).toBeCloseTo(8 / 12, 1);
    expect((await box("date")).height).toBeCloseTo(440, 0);
    expect((await box("chat")).height).toBeCloseTo(420, 0);
    const row2 = await Promise.all(["date", "chart", "form"].map(box));
    expect(new Set(row2.map((item) => Math.round(item.y))).size).toBe(1);
  });

  test("opens each tile's docs page, and Tab moves tile to tile, not into the samples", async ({
    page,
  }) => {
    await page.goto("/");
    for (const item of tiles) {
      const links = tile(page, item.id).getByRole("link");
      await expect(links).toHaveCount(1);
      await expect(links).toHaveAttribute("href", `/docs/components/${item.href}`);
      await expect(picture(page, item.id)).toHaveAttribute("inert", "");
      await expect(picture(page, item.id)).toHaveAttribute("aria-hidden", "true");
    }
    await hydrated(page);
    await tile(page, "table").getByRole("link").focus();
    for (const item of tiles.slice(1)) {
      await page.keyboard.press("Tab");
      await expect(tile(page, item.id).getByRole("link")).toBeFocused();
    }
    // The caption's link is stretched over the whole tile, picture included.
    for (const item of tiles) {
      await tile(page, item.id).scrollIntoViewIfNeeded();
      const hit = await tile(page, item.id).evaluate((el) => {
        const box = el.getBoundingClientRect();
        const target = document.elementFromPoint(
          box.left + box.width / 2,
          box.top + box.height * 0.75,
        );
        return target?.closest("a")?.getAttribute("href") ?? null;
      });
      expect(hit).toBe(`/docs/components/${item.href}`);
    }
  });

  test("sorts the table by MRR and selects two rows", async ({ page }) => {
    await page.goto("/");
    await hydrated(page);
    await watch(page, "table");
    const window = tile(page, "table").locator("[data-slot=table-window]");
    await expect(window.getByPlaceholder("Filter customers")).toBeAttached({ timeout: 4_000 });
    await expect(window).toContainText("2 selected", { timeout: 12_000 });
    await expect(window.locator("tbody tr").first()).toContainText("Meera Iyer");
    await expect(tile(page, "table").locator("[data-slot=tile-pointer]")).toHaveAttribute(
      "data-shown",
      "",
    );
  });

  test("types theme in the palette and runs Switch to dark theme", async ({ page }) => {
    await page.goto("/");
    await hydrated(page);
    await watch(page, "palette");
    const ground = tile(page, "palette").locator("[data-slot=palette-ground]");
    await expect(ground).toHaveAttribute("data-mode", "light");
    await expect(ground.locator("input")).toHaveValue("theme", { timeout: 10_000 });
    await expect(ground).toHaveAttribute("data-mode", "dark", { timeout: 10_000 });
    // Once run, the same command offers the way back.
    await expect(ground).toContainText("Switch to light theme");
    // Running it never scrolls the page.
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  });

  test("picks a range in the date picker", async ({ page }) => {
    await page.goto("/");
    await hydrated(page);
    await watch(page, "date");
    const field = tile(page, "date").locator("[data-slot=range-field]");
    await expect(field).toContainText("14 Dec – 18 Dec 2026", { timeout: 10_000 });
    await expect(field).toHaveAttribute("data-filled", "");
  });

  test("switches the chart's range and rolls its headline to the new total", async ({ page }) => {
    await page.goto("/");
    await hydrated(page);
    await watch(page, "chart");
    const chart = tile(page, "chart");
    await expect(chart).toContainText("+31.9%", { timeout: 10_000 });
    await expect(chart).toContainText("371,580", { timeout: 5_000 });
  });

  test("floats the form's labels, flags the email, clears it and confirms the account", async ({
    page,
  }) => {
    await page.goto("/");
    await hydrated(page);
    await watch(page, "form");
    const form = tile(page, "form");
    await expect(form.locator("[data-label-placement=floating]")).toHaveCount(2);
    await expect(form).toContainText("Add the domain, like name@company.com", { timeout: 10_000 });
    await expect(form).not.toContainText("Add the domain", { timeout: 5_000 });
    await expect(form).toContainText("Account created", { timeout: 10_000 });
  });

  test("sends the chat question, thinks, shows one tool step and streams the answer", async ({
    page,
  }) => {
    await page.goto("/");
    await hydrated(page);
    await watch(page, "chat");
    const chat = tile(page, "chat");
    await expect(chat).toContainText("Why did churn go up last week?", { timeout: 10_000 });
    await expect(chat).toContainText("Thinking", { timeout: 10_000 });
    await expect(chat).toContainText("Queried 48 customers and 3 tables", { timeout: 10_000 });
    await expect(chat).toContainText("win back $8,420 in MRR", { timeout: 15_000 });
  });

  test("pauses a tile off screen and with the tab hidden", async ({ page }) => {
    await page.goto("/");
    await hydrated(page);
    await watch(page, "chart");
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(tile(page, "chart")).not.toHaveAttribute("data-playing", "");
    await watch(page, "chart");
    await setTabHidden(page, true);
    await expect(tile(page, "chart")).not.toHaveAttribute("data-playing", "");
    await setTabHidden(page, false);
    await expect(tile(page, "chart")).toHaveAttribute("data-playing", "");
  });

  test("shows every tile finished and still with reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await hydrated(page);
    await grid(page).scrollIntoViewIfNeeded();
    await expect(tile(page, "table")).toContainText("2 selected");
    await expect(tile(page, "palette")).toContainText("Switch to light theme");
    await expect(tile(page, "date").locator("[data-slot=range-field]")).toContainText(
      "14 Dec – 18 Dec 2026",
    );
    await expect(tile(page, "chart")).toContainText("371,580");
    await expect(tile(page, "form")).toContainText("Account created");
    await expect(tile(page, "chat")).toContainText("win back $8,420 in MRR");
    await expect(page.locator("[data-slot=bento-tile][data-playing]")).toHaveCount(0);
    await expect(page.locator("[data-slot=tile-pointer]:visible")).toHaveCount(0);
  });

  test("stacks the tiles in one column on a phone, the table without Status, Plan and Last active", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    const xs = await Promise.all(
      tiles.map(async (item) => Math.round((await tile(page, item.id).boundingBox())?.x ?? -1)),
    );
    expect(new Set(xs).size).toBe(1);
    const ys = await Promise.all(
      tiles.map(async (item) => (await tile(page, item.id).boundingBox())?.y ?? 0),
    );
    expect([...ys].sort((a, b) => a - b)).toEqual(ys);
    const headers = tile(page, "table").locator("thead th:visible");
    await expect(headers).not.toContainText(["Status"]);
    const visible = await headers.allTextContents();
    expect(visible.join(" ")).not.toMatch(/Status|Plan|Last active/);
    expect(visible.join(" ")).toMatch(/Customer.*MRR/);
    for (const item of tiles) {
      expect((await picture(page, item.id).boundingBox())?.height ?? 0).toBeGreaterThan(250);
    }
  });
});

test("plays every tile without a render loop in the console", async ({ page }) => {
  const loops: string[] = [];
  const isLoop = (text: string) => /Maximum update depth|Minified React error #185/.test(text);
  page.on("console", (message) => {
    if (message.type() === "error" && isLoop(message.text())) loops.push(message.text());
  });
  page.on("pageerror", (error) => {
    if (isLoop(error.message)) loops.push(error.message);
  });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/system/home-preview");
  await hydrated(page);
  // Scroll each tile into view and let its loop run a few beats.
  for (const item of tiles) {
    await tile(page, item.id).scrollIntoViewIfNeeded();
    await page.waitForTimeout(1_500);
  }
  expect(loops).toEqual([]);
});
