import { expect, type Locator, type Page, test } from "@playwright/test";
import { openBlock } from "./support/block-preview";

const set = (page: Page, name: string, value: string) =>
  page
    .locator("html")
    .evaluate(
      (el, [attribute, to]) => el.setAttribute(attribute as string, to as string),
      [name, value],
    );
const height = (found: Locator) => found.evaluate((el) => el.getBoundingClientRect().height);

/** Whether the revenue line moves to its new shape when the range changes, or is there at once. */
async function movesOnChange(page: Page, block: Locator) {
  const line = block.locator("[data-slot=chart] path.recharts-area-curve").first();
  await expect(line).toBeVisible();
  // The line has drawn itself in once it stays the same.
  const settled = async () => {
    let last = "";
    await expect
      .poll(async () => {
        const now = (await line.getAttribute("d")) ?? "";
        const same = now === last;
        last = now;
        return same;
      })
      .toBe(true);
  };
  await settled();
  await page.evaluate(() => {
    const seen = new Set<string>();
    Object.assign(window, { seen });
    const look = () => {
      const path = document.querySelector("[data-slot=chart] path.recharts-area-curve");
      if (path) seen.add(`${path.getAttribute("d")} ${path.getAttribute("stroke-dasharray")}`);
      requestAnimationFrame(look);
    };
    look();
  });
  await block.getByRole("radio", { name: "90d" }).click();
  await expect(block.getByText("vs previous 90 days")).toHaveCount(4);
  await page.waitForTimeout(800);
  const shapes = await page.evaluate(() => (window as unknown as { seen: Set<string> }).seen.size);
  return shapes > 3;
}

test.describe("US-BLK-35 Density, motion and the settings sidebar", () => {
  test("tells the page its density, and controls and table rows take it", async ({ page }) => {
    const settings = await openBlock(page, "settings-01");
    const picked: (string | null)[] = [];
    for (const name of ["Compact", "Comfortable", "Default"]) {
      await settings.locator("label", { hasText: name }).click();
      picked.push(await page.locator("html").getAttribute("data-density"));
    }
    expect(picked).toEqual(["compact", "comfortable", "default"]);
    // What the attribute does to a page of the same app.
    const block = await openBlock(page, "dashboard-01");
    const sizes: number[][] = [];
    for (const density of ["compact", "default", "comfortable"]) {
      await set(page, "data-density", density);
      sizes.push([
        await height(block.getByRole("button", { name: "Export" })),
        Math.round(await height(block.locator("tbody tr").nth(1))),
      ]);
    }
    expect(sizes).toEqual([
      [32, 32],
      [38, 40],
      [44, 48],
    ]);
  });

  test("changes a chart without motion while Reduce motion is on", async ({ page }) => {
    const moving = await openBlock(page, "dashboard-01");
    expect(await movesOnChange(page, moving)).toBe(true);
    const still = await openBlock(page, "dashboard-01");
    await set(page, "data-reduced-motion", "always");
    expect(await movesOnChange(page, still)).toBe(false);
  });

  test("still reduces motion for a system that asks for it, with the setting off", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const settings = await openBlock(page, "settings-01");
    await expect(settings.getByRole("switch", { name: "Reduce motion" })).not.toBeChecked();
    const block = await openBlock(page, "dashboard-01");
    await expect(page.locator("html")).not.toHaveAttribute("data-reduced-motion");
    expect(await movesOnChange(page, block)).toBe(false);
  });
});
