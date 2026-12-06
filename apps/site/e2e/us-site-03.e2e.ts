import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { expect, type Page, test } from "@playwright/test";

const section = (page: Page) => page.locator("section[aria-labelledby=pieces-title]");
const board = (page: Page) => page.locator("[data-slot=pieces-board]");

/** Components in the registry the local build serves (staging). */
async function registryComponents(): Promise<number> {
  const index = JSON.parse(
    await readFile(
      fileURLToPath(new URL("../public/r-staging/index.json", import.meta.url)),
      "utf8",
    ),
  ) as { items: { kind: string }[] };
  return index.items.filter((item) => item.kind === "component").length;
}

test.describe("US-SITE-03 live components in Pieces, not pages", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("leads with the live component count, the title and the subtitle", async ({ page }) => {
    await page.goto("/");
    await expect(section(page).locator("[data-slot=component-count]")).toHaveText(
      `${await registryComponents()} components`,
    );
    await expect(section(page).getByRole("heading", { level: 2 })).toHaveText("Pieces, not pages.");
    await expect(section(page)).toContainText("Every component is a file you own.");
  });

  test("shows working Kolam components on the board", async ({ page }) => {
    await page.goto("/");
    const b = board(page);
    await expect(b.getByRole("button", { name: "Publish" })).toBeVisible();
    await expect(b.getByRole("button", { name: "Preview" })).toBeVisible();
    await expect(b.getByRole("combobox")).toHaveText(/Team/);
    await expect(b.getByRole("slider")).toHaveAttribute("aria-valuenow", "8");
    await expect(b.locator("[data-slot=radius-value]")).toHaveText("8 px");
    await expect(b.getByRole("button", { name: /^Search docs/ })).toContainText(/⌘|Ctrl/);
    await expect(b.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "64");
    await expect(b).toContainText("Uploading logo.svg");
    await expect(
      b.getByRole("radiogroup", { name: "Calendar range" }).getByRole("radio"),
    ).toHaveText(["Week", "Month", "Year"]);
    await expect(b.getByRole("group", { name: "November" })).toContainText("November 2026");
    await expect(b.getByRole("gridcell", { selected: true })).toHaveText("18");
    await expect(b.locator("[data-slot=toast]")).toContainText("Theme published");
  });

  test("offers Free, Pro and Team in the select once pricing ships", async ({ page }) => {
    await page.goto("/system/home-preview");
    await board(page).getByRole("combobox").click();
    await expect(page.getByRole("option")).toHaveText(["Free", "Pro", "Team"]);
  });

  test("reaches every control with Tab and works each with the keyboard", async ({ page }) => {
    await page.goto("/");
    const b = board(page);
    await b.getByRole("button", { name: "Publish" }).focus();
    const order: string[] = [];
    for (let step = 0; step < 12; step++) {
      order.push(
        await page.evaluate(() => {
          const el = document.activeElement as HTMLElement;
          if (el.closest("[role=gridcell]")) return "day";
          if (el.matches("input[type=range], [role=slider]")) return "slider";
          return el.getAttribute("role") ?? el.tagName.toLowerCase();
        }),
      );
      await page.keyboard.press("Tab");
    }
    for (const kind of ["button", "combobox", "slider", "radio", "day"]) {
      expect(order).toContain(kind);
    }

    // Select: open with the keyboard and pick another option.
    await b.getByRole("combobox").focus();
    await page.keyboard.press("Enter");
    await page.getByRole("option", { name: "Personal" }).press("Enter");
    await expect(b.getByRole("combobox")).toHaveText(/Personal/);

    // Segmented control: arrows move the choice.
    await b.getByRole("radio", { name: "Week" }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(b.getByRole("radio", { name: "Month" })).toBeChecked();

    // Calendar: arrows move, Enter picks.
    await b.getByRole("gridcell", { selected: true }).getByRole("button").focus();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    await expect(b.getByRole("gridcell", { selected: true })).toHaveText("19");

    // Search: opens the docs search dialog.
    await b.getByRole("button", { name: /^Search docs/ }).focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("dialog", { name: "Search docs" })).toBeVisible();
  });

  test("updates the board's corner radius and the value label as the slider moves", async ({
    page,
  }) => {
    await page.goto("/");
    const radius = () => board(page).evaluate((el) => getComputedStyle(el).borderTopLeftRadius);
    expect(await radius()).toBe("16px");
    await board(page).getByRole("slider").focus();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await expect(board(page).locator("[data-slot=radius-value]")).toHaveText("10 px");
    expect(await radius()).toBe("20px");
    const button = board(page).getByRole("button", { name: "Publish" });
    expect(await button.evaluate((el) => getComputedStyle(el).borderTopLeftRadius)).toBe("10px");
    await page.keyboard.press("Home");
    await expect(board(page).locator("[data-slot=radius-value]")).toHaveText("0 px");
    expect(await radius()).toBe("0px");
  });

  test("goes to the component index from Browse components", async ({ page }) => {
    await page.goto("/");
    await expect(section(page).getByRole("link", { name: "Browse components" })).toHaveAttribute(
      "href",
      "/docs/components",
    );
  });

  test("stacks the pieces in one column on a phone and hides the calendar below 480 px", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    const b = board(page);
    await expect(b.getByRole("group", { name: "November" })).toBeHidden();
    const slider = await b.getByRole("slider").boundingBox();
    const segmented = await b.getByRole("radiogroup").boundingBox();
    const progress = await b.getByRole("progressbar").boundingBox();
    expect(slider && segmented && progress).toBeTruthy();
    expect((slider?.y ?? 0) < (segmented?.y ?? 0)).toBe(true);
    expect((segmented?.y ?? 0) < (progress?.y ?? 0)).toBe(true);
    await page.setViewportSize({ width: 600, height: 900 });
    await expect(b.getByRole("group", { name: "November" })).toBeVisible();
  });
});
