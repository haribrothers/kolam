import { expect, type Locator, type Page, test } from "@playwright/test";
import { stagingToken } from "../playwright.config";

const dataTableLine =
  "Built on TanStack Table 8 (MIT) and TanStack Virtual 3 (MIT). npx kolamui add installs them too: @tanstack/react-table, @tanstack/react-virtual.";
const dataTableMarkdown =
  "Built on [TanStack Table](https://tanstack.com/table) 8 (MIT) and [TanStack Virtual](https://tanstack.com/virtual) 3 (MIT). `npx kolamui add` installs them too: `@tanstack/react-table`, `@tanstack/react-virtual`.";

const installation = (page: Page) => page.getByRole("region", { name: "Installation" });

/** The link opens the library's own site in a new tab and says so to screen readers. */
async function expectLibraryLink(scope: Locator, name: string, href: string) {
  const link = scope.getByRole("link", { name: `${name} (opens in a new tab)` });
  await expect(link).toHaveAttribute("href", href);
  await expect(link).toHaveAttribute("target", "_blank");
  await expect(link).toHaveAttribute("rel", /noopener/);
}

test.describe("US-CMP-41 Name the libraries a component is built on", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("puts the Built on line under the data table's install command, each name linked", async ({
    page,
  }) => {
    await page.goto("/docs/components/data-table");
    const line = installation(page).locator("[data-slot=built-on]");
    await expect(line).toHaveText(dataTableLine);
    await expectLibraryLink(line, "TanStack Table", "https://tanstack.com/table");
    await expectLibraryLink(line, "TanStack Virtual", "https://tanstack.com/virtual");
  });

  test("names one library and its one package on the chart page", async ({ page }) => {
    await page.goto("/docs/components/chart");
    const line = installation(page).locator("[data-slot=built-on]");
    await expect(line).toHaveText(
      "Built on Recharts 3 (MIT). npx kolamui add installs it too: recharts.",
    );
    await expectLibraryLink(line, "Recharts", "https://github.com/recharts/recharts");
  });

  test("names the command shown above it and each dnd-kit package's own version", async ({
    page,
  }) => {
    await page.goto("/docs/components/sortable");
    await expect(installation(page)).toContainText("npx kolamui add sortable");
    await expect(installation(page).locator("[data-slot=built-on]")).toHaveText(
      "Built on dnd-kit core 6 / sortable 10 (MIT). npx kolamui add installs them too: @dnd-kit/core, @dnd-kit/sortable.",
    );
  });

  test("shows no Built on line for a component with no third-party library", async ({ page }) => {
    await page.goto("/docs/components/dialog");
    await expect(installation(page)).toBeVisible();
    await expect(installation(page).locator("[data-slot=built-on]")).toHaveCount(0);
    await expect(installation(page)).not.toContainText("Built on");
  });
});

test.describe("US-CMP-39 Library chips on the component index cards", () => {
  for (const width of [390, 768, 1024, 1440]) {
    test(`shows a neutral chip per library inside its card at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/docs/components");
      const card = page.locator("[data-testid=component-card][data-name=data-table]");
      const chips = card.getByRole("list", { name: "Built on" }).getByRole("listitem");
      await expect(chips).toHaveText(["TanStack Table", "TanStack Virtual"]);
      await expect(
        page
          .locator("[data-testid=component-card][data-name=chart]")
          .getByRole("list", { name: "Built on" })
          .getByRole("listitem"),
      ).toHaveText(["Recharts"]);
      await expect(
        page
          .locator("[data-testid=component-card][data-name=dialog]")
          .getByRole("list", { name: "Built on" }),
      ).toHaveCount(0);
      const box = await card.boundingBox();
      for (const chip of await chips.all()) {
        const inner = await chip.boundingBox();
        expect(box && inner).toBeTruthy();
        if (!box || !inner) continue;
        expect(inner.x).toBeGreaterThanOrEqual(box.x);
        expect(inner.x + inner.width).toBeLessThanOrEqual(box.x + box.width + 0.5);
        expect(inner.y + inner.height).toBeLessThanOrEqual(box.y + box.height + 0.5);
      }
      const sideways = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(sideways).toBe(false);
    });
  }

  test("keeps the chips quieter than the New and Base UI only badges", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/docs/components");
    const chip = page
      .locator("[data-testid=component-card][data-name=data-table]")
      .getByRole("listitem")
      .first();
    const style = await chip.evaluate((node) => {
      const css = getComputedStyle(node);
      return { weight: Number(css.fontWeight), border: css.borderTopWidth };
    });
    expect(style.weight).toBeLessThan(600);
    expect(style.border).toBe("0px");
  });
});

test.describe("US-SITE-13 The Built on line in the Markdown and llms-full.txt", () => {
  test("puts the linked line in the page's .md, the same as /r/<name>.md", async ({ request }) => {
    const page = await (await request.get("/docs/components/data-table.md")).text();
    const installationPart = page.slice(page.indexOf("## Installation"), page.indexOf("## Ex"));
    expect(installationPart).toContain(dataTableMarkdown);
    const served = await request.get("/r-staging/data-table.md", {
      headers: { Authorization: `Bearer ${stagingToken}` },
    });
    expect(served.status()).toBe(200);
    expect(await served.text()).toContain(dataTableMarkdown);
    const dialog = await (await request.get("/docs/components/dialog.md")).text();
    expect(dialog).not.toContain("Built on");
  });

  test("copies the same line with Copy as Markdown", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/docs/components/data-table");
    await page.getByRole("button", { name: "Copy as Markdown" }).click();
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toContain(dataTableMarkdown);
  });

  test("names a block's libraries, through every item it uses, in its /r/<name>.md", async ({
    request,
  }) => {
    const served = await request.get("/r-staging/table-basic.md", {
      headers: { Authorization: `Bearer ${stagingToken}` },
    });
    expect(await served.text()).toContain(dataTableMarkdown);
  });

  test("puts the line in the data table's part of llms-full.txt", async ({ request }) => {
    const full = await (await request.get("/llms-full.txt")).text();
    expect(full).toContain(dataTableMarkdown);
    expect(full).toContain(
      "Built on [Recharts](https://github.com/recharts/recharts) 3 (MIT). `npx kolamui add` installs it too: `recharts`.",
    );
  });
});

test.describe("US-DATA-26 Built on note on the Tables example cards", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("names the libraries of every item the example uses, linked", async ({ page }) => {
    await page.goto("/data/tables");
    const card = page.locator("[data-example=table-basic]");
    const note = card.locator("[data-slot=built-on]");
    await expect(note).toHaveText("Built on TanStack Table and TanStack Virtual");
    await expectLibraryLink(note, "TanStack Table", "https://tanstack.com/table");
    await expectLibraryLink(note, "TanStack Virtual", "https://tanstack.com/virtual");
    await expect(page.locator("[data-slot=built-on]")).toHaveCount(16);
  });

  test("lists the same libraries' packages in the Code footer", async ({ page }) => {
    await page.goto("/data/tables");
    const card = page.locator("[data-example=table-basic]");
    await card.getByRole("tab", { name: "Code" }).click();
    await expect(card.locator("[data-slot=example-uses]")).toHaveText(
      /· adds @tanstack\/react-table, @tanstack\/react-virtual$/,
    );
  });
});

test.describe("US-DATA-29 Built on note on the Charts example cards", () => {
  test.use({ viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce" });

  test("names Recharts on every chart card, linked", async ({ page }) => {
    await page.goto("/data/charts");
    const notes = page.locator("[data-slot=chart-example] [data-slot=built-on]");
    await expect(notes).toHaveCount(31);
    const note = page.locator("#chart-area-default [data-slot=built-on]");
    await expect(note).toHaveText("Built on Recharts");
    await expectLibraryLink(note, "Recharts", "https://github.com/recharts/recharts");
  });
});

test.describe("US-BLK-08 Built on line on a block page", () => {
  test("lists the block's libraries with versions and licences", async ({ page }) => {
    await page.goto("/blocks/data-table-01");
    await expect(page.getByText("Install it with npx kolamui add data-table-01.")).toBeVisible();
    await expect(page.locator("[data-slot=built-on]")).toHaveText(dataTableLine);
    await page.goto("/blocks/charts-01");
    await expect(page.locator("[data-slot=built-on]")).toHaveText(
      "Built on Recharts 3 (MIT). npx kolamui add installs it too: recharts.",
    );
  });
});
