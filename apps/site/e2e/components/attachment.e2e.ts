import { expect, type Locator, type Page, test } from "@playwright/test";

const looks = [
  { name: "light", query: "mode=light" },
  { name: "dark", query: "mode=dark" },
  { name: "high contrast", query: "theme=high-contrast" },
];
const primitives = ["base-ui", "radix"];

async function open(page: Page, query = "") {
  await page.goto(`/preview/attachment${query ? `?${query}` : ""}`);
  await expect(page.locator("main[data-ready]")).toBeVisible();
}

type Property = "backgroundColor" | "color" | "borderTopColor";

/** The computed value of `property` on the element, and of the token where the element sits. */
function withToken(locator: Locator, property: Property, token: string) {
  return locator.evaluate(
    (el, { property, token }) => {
      const probe = document.createElement("span");
      probe.style.color = `var(${token})`;
      el.appendChild(probe);
      const expected = getComputedStyle(probe).color;
      probe.remove();
      return [getComputedStyle(el)[property], expected];
    },
    { property, token },
  );
}

async function expectToken(locator: Locator, property: Property, token: string) {
  const [shown, expected] = await withToken(locator, property, token);
  expect(shown, `${property} is ${token}`).toBe(expected);
}

const box = async (locator: Locator) =>
  (await locator.boundingBox()) as { x: number; y: number; width: number; height: number };

/** The attachment on the states sheet whose name or picture is `name`, in the panel `panel`. */
const inPanel = (page: Page, panel: string) =>
  page.locator("main section").filter({ has: page.getByText(panel, { exact: true }) });

test.describe("US-CMP-49 Attachment", () => {
  for (const look of looks) {
    test(`shows a 48 px file chip on the surface with a 32 px accent tile in ${look.name}`, async ({
      page,
    }) => {
      await open(page, `view=states&${look.query}`);
      const panel = inPanel(page, "file · in the prompt");
      const chip = panel.locator("[data-slot=attachment-chip]");
      expect((await box(chip)).height).toBe(48);
      await expectToken(chip, "backgroundColor", "--surface");
      await expectToken(chip, "borderTopColor", "--border");
      const tile = panel.locator("[data-slot=attachment-preview]");
      expect(await box(tile)).toMatchObject({ width: 32, height: 32 });
      await expectToken(tile, "backgroundColor", "--accent-subtle");
      await expect(tile.locator("svg")).toBeVisible();
      await expect(panel.locator("[data-slot=attachment-name]")).toHaveText("q4-report.pdf");
      await expect(panel.locator("[data-slot=attachment-detail]")).toHaveText("PDF · 2.4 MB");
      await expect(panel.getByRole("button", { name: "Remove q4-report.pdf" })).toBeVisible();
    });

    test(`fills a 3 px accent bar on the track while uploading in ${look.name}`, async ({
      page,
    }) => {
      await open(page, `view=states&${look.query}`);
      const panel = inPanel(page, "uploading");
      await expect(panel.locator("[data-slot=attachment-detail]")).toHaveText("Uploading · 64%");
      const chip = await box(panel.locator("[data-slot=attachment-chip]"));
      const indicator = panel.locator("[data-slot=progress-indicator]");
      const track = indicator.locator("..");
      const bar = await box(track);
      expect(bar.height).toBe(3);
      expect(Math.round(chip.y + chip.height - (bar.y + bar.height))).toBeLessThanOrEqual(1);
      expect(Math.abs(bar.width - chip.width)).toBeLessThanOrEqual(2);
      await expect
        .poll(async () => Math.round(((await box(indicator)).width / bar.width) * 100))
        .toBe(64);
      await expectToken(indicator, "backgroundColor", "--accent");
      await expectToken(track, "backgroundColor", "--track");
      // The bar's label is read, not shown: the detail says it in words.
      await expect(panel.getByRole("progressbar")).toHaveAccessibleName(
        /Uploading brand-guide\.pdf/,
      );
      const label = panel.locator(
        "[data-slot=progress] > div > :first-child:not(:has([data-slot=progress-indicator]))",
      );
      await expect(label).toHaveCount(1);
      expect((await box(label)).width).toBeLessThanOrEqual(1);
      expect(chip.height).toBe(48);
    });

    test(`shows a failed upload with a danger edge and the full message in an alert in ${look.name}`, async ({
      page,
    }) => {
      await open(page, `view=states&${look.query}`);
      const panel = inPanel(page, "error");
      await expectToken(panel.locator("[data-slot=attachment-chip]"), "borderTopColor", "--danger");
      const tile = panel.locator("[data-slot=attachment-preview]");
      await expectToken(tile, "backgroundColor", "--danger-subtle");
      await expectToken(tile, "color", "--danger-text");
      const detail = panel.locator("[data-slot=attachment-detail]");
      await expect(detail).toHaveText("Over 10 MB");
      await expectToken(detail, "color", "--danger-text");
      const alert = panel.getByRole("alert");
      await expect(alert).toHaveText("Couldn't upload logo-hires.png. The file is over 10 MB.");
      await expectToken(alert, "color", "--danger-text");
    });
  }

  test("shows a picture as a 96 px thumbnail in the prompt and up to 240 px in a message", async ({
    page,
  }) => {
    await open(page, "view=states");
    const thumbnail = inPanel(page, "image · thumbnail");
    const picture = thumbnail.getByRole("img", { name: "offsite-sunset.png" });
    expect(await box(picture)).toMatchObject({ width: 96, height: 96 });
    const remove = await box(thumbnail.getByRole("button", { name: "Remove offsite-sunset.png" }));
    const frame = await box(picture);
    // The remove button sits on the top end corner, inside the picture.
    expect(remove.y).toBeGreaterThanOrEqual(frame.y);
    expect(remove.y + remove.height).toBeLessThan(frame.y + frame.height / 2);
    expect(remove.x + remove.width).toBeLessThanOrEqual(frame.x + frame.width);
    expect(remove.x).toBeGreaterThan(frame.x + frame.width / 2);

    const shown = inPanel(page, "image · in a message").getByRole("img", {
      name: "offsite-sunset.png",
    });
    expect((await box(shown)).width).toBe(240);
    await expect(inPanel(page, "image · in a message").getByRole("button")).toHaveCount(0);
  });

  test("ends a long name with an ellipsis on one line", async ({ page }) => {
    await open(page, "view=states");
    const name = inPanel(page, "file · in the prompt").locator("[data-slot=attachment-name]");
    await name.evaluate((el) => {
      el.textContent = "quarterly-business-review-for-the-board-final-version-3.pdf";
    });
    const look = await name.evaluate((el) => ({
      overflow: getComputedStyle(el).textOverflow,
      wraps: getComputedStyle(el).whiteSpace,
      clipped: el.scrollWidth > el.clientWidth,
      lines: Math.round(
        el.getBoundingClientRect().height / Number.parseFloat(getComputedStyle(el).lineHeight),
      ),
    }));
    expect(look).toEqual({ overflow: "ellipsis", wraps: "nowrap", clipped: true, lines: 1 });
    expect(
      (await box(inPanel(page, "file · in the prompt").locator("[data-slot=attachment-chip]")))
        .width,
    ).toBeLessThanOrEqual(240);
  });

  test("is read only in a message, and its name is a link that opens the file", async ({
    page,
  }) => {
    await open(page, "view=states");
    const panel = inPanel(page, "in a message · read only");
    await expect(panel.getByRole("button")).toHaveCount(0);
    const link = panel.getByRole("link", { name: "invoice-0042.pdf" });
    await expect(link).toHaveAttribute("href", "#invoice-0042");
    // The link covers the chip: a click on its edge opens the file too.
    const chip = await box(panel.locator("[data-slot=attachment-chip]"));
    await page.mouse.click(chip.x + chip.width - 6, chip.y + chip.height / 2);
    await expect(page).toHaveURL(/#invoice-0042$/);
    // From the keyboard, the ring goes around the whole chip.
    await link.focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    await expect(link).toBeFocused();
    expect(await link.evaluate((el) => getComputedStyle(el, "::after").boxShadow)).not.toBe("none");
  });

  test("wraps several attachments onto more lines in a narrow row", async ({ page }) => {
    await open(page, "view=states");
    const items = page.getByTestId("attachment-row").locator("[data-slot=attachment]");
    await expect(items).toHaveCount(3);
    const tops = new Set<number>();
    for (const item of await items.all()) tops.add(Math.round((await box(item)).y));
    expect(tops.size).toBeGreaterThan(1);
  });

  for (const primitive of primitives) {
    test(`removes a file with its named button from the keyboard (${primitive})`, async ({
      page,
    }) => {
      await open(page, `primitives=${primitive}`);
      const remove = page.getByRole("button", { name: "Remove q4-report.pdf" });
      await remove.focus();
      expect(await remove.evaluate((el) => getComputedStyle(el).boxShadow)).not.toBe("none");
      await page.keyboard.press("Enter");
      await expect(page.locator("main").getByText("q4-report.pdf")).toHaveCount(0);
      await expect(page.locator("main [data-slot=attachment]")).toHaveCount(3);
      await expect(page.locator("main").getByRole("progressbar")).toHaveAttribute(
        "aria-valuenow",
        "64",
      );
    });
  }

  test("shows files and a picture in a message", async ({ page }) => {
    await open(page, "example=in-a-message");
    const attachments = page.locator("main [data-slot=message-attachments]");
    await expect(attachments).toHaveCount(2);
    await expect(
      attachments.first().getByRole("link", { name: "offsite-sunset.png" }),
    ).toBeVisible();
    await expect(attachments.last().getByRole("link", { name: "invoice-0042.pdf" })).toBeVisible();
    await expect(page.locator("main").getByRole("button", { name: /^Remove/ })).toHaveCount(0);
  });

  test("puts the remove button and the bar's start on the other side right to left", async ({
    page,
  }) => {
    await open(page, "view=states");
    await page.evaluate(() => document.documentElement.setAttribute("dir", "rtl"));
    const file = inPanel(page, "file · in the prompt");
    const chip = await box(file.locator("[data-slot=attachment-chip]"));
    const remove = await box(file.getByRole("button", { name: "Remove q4-report.pdf" }));
    const tile = await box(file.locator("[data-slot=attachment-preview]"));
    expect(remove.x).toBeLessThan(tile.x);
    expect(remove.x - chip.x).toBeLessThan(chip.x + chip.width - (tile.x + tile.width));

    const thumbnail = inPanel(page, "image · thumbnail");
    const picture = await box(thumbnail.getByRole("img"));
    const corner = await box(thumbnail.getByRole("button"));
    expect(corner.x).toBeLessThan(picture.x + picture.width / 2);

    const uploading = inPanel(page, "uploading");
    const indicator = await box(uploading.locator("[data-slot=progress-indicator]"));
    const bar = await box(uploading.locator("[data-slot=attachment-chip]"));
    expect(Math.round(indicator.x + indicator.width)).toBeGreaterThanOrEqual(
      Math.round(bar.x + bar.width) - 2,
    );
  });
});
