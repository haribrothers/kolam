import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { expect, type Page, test } from "@playwright/test";
import { hydrated, loopOf, runningLoops, styleOf } from "./support/home-motion";

const section = (page: Page) => page.locator("section[aria-labelledby=pieces-title]");
const board = (page: Page) => page.locator("[data-slot=pieces-board]");
const pieces = (page: Page) => board(page).locator("[data-slot=board-piece]:visible");
const selected = (page: Page) => board(page).locator("[role=gridcell][aria-selected=true]");

/** Components in the registry the local build serves (staging); effects don't count. */
async function registryComponents(): Promise<number> {
  const index = JSON.parse(
    await readFile(
      fileURLToPath(new URL("../public/r-staging/index.json", import.meta.url)),
      "utf8",
    ),
  ) as { items: { kind: string; meta?: { family?: string } }[] };
  return index.items.filter((item) => item.kind === "component" && !item.meta?.family).length;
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
    await expect(pieces(page)).toHaveCount(8);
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
    // The 18th starts a range that runs to the 21st.
    await expect(selected(page).first()).toHaveText("18");
    await expect(selected(page).last()).toHaveText("21");
    await expect(b.locator("[data-slot=toast]")).toContainText("Theme published");
  });

  test("draws the select's open list under it, following the choice", async ({ page }) => {
    await page.goto("/");
    await hydrated(page);
    const preview = board(page).locator("[data-slot=select-preview]");
    await expect(preview).toHaveAttribute("aria-hidden", "true");
    await expect(preview.locator("li")).toHaveText(["Personal", "Team", "Company"]);
    await expect(preview.locator("li.font-medium")).toHaveText("Team");
    await board(page).getByRole("combobox").click();
    await page.getByRole("option", { name: "Company" }).click();
    await expect(preview.locator("li.font-medium")).toHaveText("Company");
  });

  test("offers Free, Pro and Team in the select once pricing ships", async ({ page }) => {
    await page.goto("/system/home-preview");
    await hydrated(page);
    await expect(board(page).locator("[data-slot=select-preview] li")).toHaveText([
      "Free",
      "Pro",
      "Team",
    ]);
    await board(page).getByRole("combobox").click();
    await expect(page.getByRole("option")).toHaveText(["Free", "Pro", "Team"]);
  });

  test("floats every piece at its own pace and holds one still while it is used", async ({
    page,
  }) => {
    await page.goto("/");
    await hydrated(page);
    await board(page).scrollIntoViewIfNeeded();
    await expect(board(page)).toHaveAttribute("data-home-motion", "running");
    const loops = await Promise.all(
      Array.from({ length: 8 }, (_, index) => loopOf(pieces(page).nth(index))),
    );
    expect(loops.map((loop) => loop?.name)).toEqual(Array(8).fill("home-bob"));
    expect(loops.map((loop) => Math.round(loop?.duration ?? 0))).toEqual([
      9_000, 11_000, 10_000, 8_000, 12_000, 9_000, 13_000, 10_000,
    ]);
    expect(loops.map((loop) => Math.round(loop?.delay ?? 1) || 0)).toEqual([
      0, -4_000, -2_000, -6_000, -3_000, -5_000, -7_000, -1_000,
    ]);
    const slider = pieces(page).nth(2);
    expect(await styleOf(slider, "rotate")).toBe("-1deg");
    expect(await styleOf(slider, "animation-play-state")).toBe("running");
    // The piece is moving, so the pointer is put on it without waiting for it to rest.
    await slider.hover({ force: true });
    expect(await styleOf(slider, "animation-play-state")).toBe("paused");
    expect(await styleOf(pieces(page).nth(0), "animation-play-state")).toBe("running");
    await page.mouse.move(0, 0);
    await board(page).getByRole("slider").focus();
    expect(await styleOf(slider, "animation-play-state")).toBe("paused");
  });

  test("keeps every piece still and level with reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await hydrated(page);
    await board(page).scrollIntoViewIfNeeded();
    expect(await runningLoops(board(page))).toBe(0);
    for (const index of [0, 2, 6]) {
      expect(await styleOf(pieces(page).nth(index), "rotate")).toBe("none");
    }
  });

  test("pauses the pieces while the board is off screen", async ({ page }) => {
    await page.goto("/");
    await hydrated(page);
    await expect(board(page)).toHaveAttribute("data-home-motion", "paused");
    expect(await styleOf(pieces(page).first(), "animation-play-state")).toBe("paused");
    await board(page).scrollIntoViewIfNeeded();
    await expect(board(page)).toHaveAttribute("data-home-motion", "running");
    expect(await styleOf(pieces(page).first(), "animation-play-state")).toBe("running");
  });

  test("reaches every control with Tab and works each with the keyboard", async ({ page }) => {
    await page.goto("/");
    await hydrated(page);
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

    // Calendar: arrows move, Enter starts a new range on that day.
    await selected(page).first().getByRole("button").focus();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    await expect(selected(page)).toHaveText(["19"]);

    // Search: opens the docs search dialog.
    await b.getByRole("button", { name: /^Search docs/ }).focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("dialog", { name: "Search docs" })).toBeVisible();
  });

  test("updates the board's corner radius and the value label as the slider moves", async ({
    page,
  }) => {
    await page.goto("/");
    await hydrated(page);
    const radius = () => board(page).evaluate((el) => getComputedStyle(el).borderTopLeftRadius);
    expect(await radius()).toBe("20px");
    await board(page).getByRole("slider").focus();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await expect(board(page).locator("[data-slot=radius-value]")).toHaveText("10 px");
    expect(await radius()).toBe("25px");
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

  test("shows six pieces on a phone, without the search field and the calendar", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    const b = board(page);
    await expect(pieces(page)).toHaveCount(6);
    await expect(b.getByRole("group", { name: "November" })).toBeHidden();
    await expect(b.getByRole("button", { name: /^Search docs/ })).toBeHidden();
    const slider = await b.getByRole("slider").boundingBox();
    const segmented = await b.getByRole("radiogroup").boundingBox();
    const progress = await b.getByRole("progressbar").boundingBox();
    expect(slider && segmented && progress).toBeTruthy();
    expect((slider?.y ?? 0) < (segmented?.y ?? 0)).toBe(true);
    expect((segmented?.y ?? 0) < (progress?.y ?? 0)).toBe(true);
    // Every piece stays inside the board.
    const frame = await b.boundingBox();
    for (const box of await pieces(page).evaluateAll((els) =>
      els.map((el) => el.getBoundingClientRect().toJSON() as { left: number; right: number }),
    )) {
      expect(box.left).toBeGreaterThanOrEqual(frame?.x ?? 0);
      expect(box.right).toBeLessThanOrEqual((frame?.x ?? 0) + (frame?.width ?? 0));
    }
    // "Browse components" sits below the board, across the column.
    const browse = section(page).getByRole("link", { name: "Browse components" });
    await expect(browse).toBeVisible();
    expect((await browse.boundingBox())?.y ?? 0).toBeGreaterThan(
      (frame?.y ?? 0) + (frame?.height ?? 0),
    );
    await page.setViewportSize({ width: 1024, height: 900 });
    await expect(b.getByRole("group", { name: "November" })).toBeVisible();
    await expect(b.getByRole("button", { name: /^Search docs/ })).toBeVisible();
  });
});
