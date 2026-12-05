import { expect, type Locator, type Page, test } from "@playwright/test";

// Every drag interaction has a keyboard path and a button alternative: something a single click
// or tap does without dragging. One row per drag in the core components.

interface DragAlternative {
  /** The component whose demo has the drag. */
  item: string;
  /** What is dragged. */
  drag: string;
  keyboard: (page: Page) => Promise<void>;
  button: (page: Page) => Promise<void>;
}

/** A point inside an element, as fractions of its width and height. */
async function pointAt(target: Locator, x: number, y: number) {
  const box = await target.boundingBox();
  if (!box) throw new Error("not visible");
  return { x: box.x + box.width * x, y: box.y + box.height * y };
}

const tasks = (page: Page) => page.getByRole("list", { name: "Tasks" });
const taskOrder = (page: Page) => page.getByTestId("task-order");
const settle = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        let frames = 0;
        const next = () => (++frames >= 4 ? resolve() : requestAnimationFrame(next));
        requestAnimationFrame(next);
      }),
  );

const numberOf = (control: Locator) =>
  control.getAttribute("aria-valuenow").then((value) => Number(value));

async function openFilters(page: Page) {
  await page.getByRole("button", { name: "Filters" }).click();
  const drawer = page.locator("[data-slot=drawer-content]");
  await expect(drawer).toHaveAttribute("data-snap-index", "0");
  return drawer;
}

const rows: DragAlternative[] = [
  {
    item: "sortable",
    drag: "a list item to a new place",
    // Each key waits for the announcement of the one before, as a person listening would.
    keyboard: async (page) => {
      const status = page.locator("[data-slot=sortable-status]").first();
      await tasks(page).getByRole("button", { name: "Build", exact: true }).focus();
      await page.keyboard.press("Space");
      await expect(status).toHaveText("Picked up Build. Use arrows, Space to drop.");
      await settle(page);
      await page.keyboard.press("ArrowUp");
      await expect(status).toHaveText("Build is over position 1 of 3.");
      await page.keyboard.press("Space");
      await expect(taskOrder(page)).toHaveText("Order: Build, Design, Launch");
    },
    button: async (page) => {
      const status = page.locator("[data-slot=sortable-status]").first();
      await tasks(page).getByRole("button", { name: "Build", exact: true }).click();
      await expect(status).toHaveText(
        "Picked up Build. Click the item whose place it takes, or press Escape.",
      );
      await expect(tasks(page).getByRole("button", { name: "Build", exact: true })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      await tasks(page).getByRole("button", { name: "Design", exact: true }).click();
      await expect(taskOrder(page)).toHaveText("Order: Build, Design, Launch");
      await expect(status).toHaveText("Build moved to position 1 of 3.");
    },
  },
  {
    item: "sortable",
    drag: "a grid item by its grip",
    keyboard: async (page) => {
      const grip = page.getByRole("button", { name: "Move Vermilion" });
      const status = page.locator("[data-slot=sortable-status]").nth(1);
      await grip.focus();
      await page.keyboard.press("Space");
      await expect(status).toHaveText("Picked up Vermilion. Use arrows, Space to drop.");
      await settle(page);
      await page.keyboard.press("ArrowRight");
      await expect(status).toHaveText("Vermilion is over position 2 of 6.");
      await page.keyboard.press("Space");
      await expect(status).toHaveText("Vermilion moved to position 2 of 6.");
    },
    button: async (page) => {
      await page.getByRole("button", { name: "Move Vermilion" }).click();
      await page.getByRole("button", { name: "Move Peacock" }).click();
      const palette = page.locator("[data-slot=sortable]").nth(1);
      await expect(palette.locator("[data-slot=sortable-status]")).toHaveText(
        "Vermilion moved to position 3 of 6.",
      );
      await expect(palette.locator("[data-slot=sortable-item]").nth(2)).toContainText("Vermilion");
      // A second click on the same item, or Escape, puts it back.
      await page.getByRole("button", { name: "Move Turmeric" }).click();
      await page.keyboard.press("Escape");
      await expect(palette.locator("[data-slot=sortable-status]")).toHaveText(
        "Cancelled. Turmeric is back in position 1 of 6.",
      );
    },
  },
  {
    item: "resizable",
    drag: "the handle between two panels",
    keyboard: async (page) => {
      const handle = page.getByRole("separator", { name: "Resize sidebar" });
      const before = await numberOf(handle);
      await handle.focus();
      await page.keyboard.press("ArrowRight");
      expect(await numberOf(handle)).toBeGreaterThan(before);
      await page.keyboard.press("Enter");
      await expect(handle).toHaveAttribute("aria-valuenow", "0");
    },
    button: async (page) => {
      const sidebar = page.getByRole("separator", { name: "Resize sidebar" });
      await sidebar.dblclick();
      await expect(sidebar).toHaveAttribute("aria-valuenow", "0");
      await sidebar.dblclick();
      await expect(sidebar).toHaveAttribute("aria-valuenow", "30");
      // A panel that can't collapse goes back to its default size.
      const terminal = page.getByRole("separator", { name: "Resize terminal" });
      await terminal.focus();
      await page.keyboard.press("ArrowDown");
      await expect(terminal).not.toHaveAttribute("aria-valuenow", "60");
      await terminal.dblclick();
      await expect(terminal).toHaveAttribute("aria-valuenow", "60");
    },
  },
  {
    item: "drawer",
    drag: "the handle between snap points",
    keyboard: async (page) => {
      const drawer = await openFilters(page);
      const handle = drawer.getByRole("button", { name: "Expand drawer" });
      await handle.focus();
      await page.keyboard.press("ArrowUp");
      await expect(drawer).toHaveAttribute("data-snap-index", "1");
      await expect(drawer.getByRole("button", { name: "Collapse drawer" })).toBeFocused();
      await page.keyboard.press("ArrowDown");
      await expect(drawer).toHaveAttribute("data-snap-index", "0");
      await page.keyboard.press("Enter");
      await expect(drawer).toHaveAttribute("data-snap-index", "1");
    },
    button: async (page) => {
      const drawer = await openFilters(page);
      await drawer.getByRole("button", { name: "Expand drawer" }).click();
      await expect(drawer).toHaveAttribute("data-snap-index", "1");
      await drawer.getByRole("button", { name: "Collapse drawer" }).click();
      await expect(drawer).toHaveAttribute("data-snap-index", "0");
    },
  },
  {
    item: "drawer",
    drag: "the panel down to close it",
    keyboard: async (page) => {
      await page.getByRole("button", { name: "Sort" }).click();
      await expect(page.getByRole("dialog", { name: "Sort by" })).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog", { name: "Sort by" })).toHaveCount(0);
    },
    button: async (page) => {
      await page.getByRole("button", { name: "Sort" }).click();
      await page
        .getByRole("dialog", { name: "Sort by" })
        .getByRole("button", { name: "Done" })
        .click();
      await expect(page.getByRole("dialog", { name: "Sort by" })).toHaveCount(0);
    },
  },
  {
    item: "slider",
    drag: "the thumb along the track",
    keyboard: async (page) => {
      const volume = page.getByRole("slider", { name: "Volume" });
      const before = await numberOf(volume);
      await volume.focus();
      await page.keyboard.press("ArrowRight");
      expect(await numberOf(volume)).toBe(before + 1);
    },
    button: async (page) => {
      const volume = page.getByRole("slider", { name: "Volume" });
      const track = page.locator("[data-slot=slider]").first();
      const point = await pointAt(track, 0.9, 0.5);
      await page.mouse.click(point.x, point.y);
      expect(await numberOf(volume)).toBeGreaterThan(80);
    },
  },
  {
    item: "carousel",
    drag: "the slides sideways (swipe)",
    keyboard: async (page) => {
      const region = page.getByRole("region", { name: "Featured customers" });
      await region.locator("[data-slot=carousel-viewport]").focus();
      await page.keyboard.press("ArrowRight");
      await expect(region.locator("[aria-live]")).toHaveText("Slide 2 of 4");
    },
    button: async (page) => {
      const region = page.getByRole("region", { name: "Featured customers" });
      await region.getByRole("button", { name: "Next slide" }).click();
      await expect(region.locator("[aria-live]")).toHaveText("Slide 2 of 4");
      await region.getByRole("button", { name: "Go to slide 4" }).click();
      await expect(region.locator("[aria-live]")).toHaveText("Slide 4 of 4");
    },
  },
  {
    item: "color-picker",
    drag: "the saturation and brightness handle, and the hue",
    keyboard: async (page) => {
      const panel = page.getByRole("group", { name: "Overlay colour" });
      const area = panel.getByRole("slider", { name: "Saturation and brightness" });
      const before = await area.getAttribute("aria-valuetext");
      await area.focus();
      await page.keyboard.press("ArrowRight");
      await expect(area).not.toHaveAttribute("aria-valuetext", before ?? "");
      const hue = panel.getByRole("slider", { name: "Hue" });
      const hueBefore = await numberOf(hue);
      await hue.focus();
      await page.keyboard.press("ArrowRight");
      expect(await numberOf(hue)).not.toBe(hueBefore);
    },
    button: async (page) => {
      const panel = page.getByRole("group", { name: "Overlay colour" });
      const area = panel.getByRole("slider", { name: "Saturation and brightness" });
      const point = await pointAt(area.locator(".."), 0.25, 0.25);
      await page.mouse.click(point.x, point.y);
      await expect(area).toHaveAttribute("aria-valuetext", "Saturation 25%, brightness 75%");
      const hue = panel.getByRole("slider", { name: "Hue" });
      const huePoint = await pointAt(hue.locator(".."), 0.5, 0.5);
      await page.mouse.click(huePoint.x, huePoint.y);
      expect(Math.abs((await numberOf(hue)) - 180)).toBeLessThan(10);
    },
  },
  {
    item: "number-field",
    drag: "the label sideways (scrub)",
    keyboard: async (page) => {
      const opacity = page.getByRole("textbox", { name: "Opacity" });
      const before = await opacity.inputValue();
      await opacity.focus();
      await page.keyboard.press("ArrowUp");
      await expect(opacity).not.toHaveValue(before);
    },
    button: async (page) => {
      const field = page
        .locator("[data-slot=number-field]")
        .filter({ has: page.getByRole("textbox", { name: "Opacity" }) });
      const opacity = field.getByRole("textbox", { name: "Opacity" });
      const before = await opacity.inputValue();
      await field.getByRole("button", { name: "Increase" }).click();
      await expect(opacity).not.toHaveValue(before);
    },
  },
  {
    item: "toast",
    drag: "a toast away (swipe to dismiss)",
    keyboard: async (page) => {
      await page.getByRole("button", { name: "Save changes" }).click();
      const toast = page.locator("[data-slot=toaster] [data-slot=toast]").first();
      await expect(toast).toBeVisible();
      await page.keyboard.press("F6");
      const close = toast.getByRole("button", { name: "Close", includeHidden: true });
      for (
        let tab = 0;
        tab < 5 && !(await close.evaluate((el) => el === document.activeElement));
        tab++
      )
        await page.keyboard.press("Tab");
      await expect(close).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(toast).toHaveCount(0);
    },
    button: async (page) => {
      await page.getByRole("button", { name: "Save changes" }).click();
      const toast = page.locator("[data-slot=toaster] [data-slot=toast]").first();
      await toast.getByRole("button", { name: "Close", includeHidden: true }).click();
      await expect(toast).toHaveCount(0);
    },
  },
  {
    item: "file-upload",
    drag: "files onto the drop zone",
    keyboard: async (page) => {
      const zone = page.getByRole("button", { name: "Drop files or browse" });
      await zone.focus();
      const chooser = page.waitForEvent("filechooser");
      await page.keyboard.press("Enter");
      await chooser;
    },
    button: async (page) => {
      const chooser = page.waitForEvent("filechooser");
      await page.getByRole("button", { name: "Drop files or browse" }).click();
      await chooser;
    },
  },
  {
    item: "scroll-area",
    drag: "the scrollbar thumb",
    keyboard: async (page) => {
      const viewport = page.getByTestId("releases");
      await viewport.focus();
      await page.keyboard.press("PageDown");
      await expect.poll(() => viewport.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
    },
    button: async (page) => {
      const viewport = page.getByTestId("releases");
      const area = page.locator("[data-slot=scroll-area]").filter({ has: viewport });
      await viewport.hover();
      const scrollbar = area.locator("[data-slot=scroll-area-scrollbar]").first();
      const point = await pointAt(scrollbar, 0.5, 0.9);
      await page.mouse.click(point.x, point.y);
      await expect.poll(() => viewport.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
    },
  },
];

for (const primitives of ["base-ui", "radix"] as const) {
  test.describe(`NFR-A11Y-05 drag alternatives (${primitives})`, () => {
    for (const row of rows) {
      for (const path of ["keyboard", "button"] as const) {
        test(`${row.item}: ${row.drag} has a ${path} alternative`, async ({ page }) => {
          await page.goto(`/preview/${row.item}?primitives=${primitives}`);
          await expect(page.locator("main[data-ready]")).toBeVisible();
          await row[path](page);
        });
      }
    }
  });
}
