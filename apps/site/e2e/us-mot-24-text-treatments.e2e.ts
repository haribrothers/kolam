import { expect, type Page, test } from "@playwright/test";
import { openAnimation, playgroundFrame } from "./support/animation-playground";
import { apart, onStage, patches } from "./support/patches";
import { speedWhilePlaying } from "./support/speed";

async function open(page: Page, name: string, query = "") {
  await openAnimation(page, `/effects/${name}/playground?${query}`);
  const item = onStage(page, name);
  await expect(item).toBeVisible();
  return item;
}

test.describe("US-MOT-24 colour-flow-text", () => {
  for (const fill of ["gradient", "mesh", "image"]) {
    test(`moves its ${fill} through the letters`, async ({ page }) => {
      const item = await open(page, "colour-flow-text", `fill=${fill}&speed=fast`);
      const before = await patches(item);
      await expect.poll(async () => apart(before, await patches(item))).toBeGreaterThan(1);
    });
  }

  test("says when a colour is below 4.5:1 on the background, and only then", async ({ page }) => {
    const hint = playgroundFrame(page).getByText("Some of this text is below 4.5:1 contrast.");
    await open(page, "colour-flow-text", "stage-mode=light&color1=%23ffee99");
    await expect(hint).toBeVisible();
    await open(page, "colour-flow-text", "stage-mode=light");
    await expect(hint).toHaveCount(0);
    await open(page, "colour-flow-text", "stage-mode=dark");
    await expect(hint).toHaveCount(0);
    const dark = "color1=%23222222&color2=%23333333&color3=%23111111";
    await open(page, "colour-flow-text", `stage-mode=light&${dark}`);
    await expect(hint).toHaveCount(0);
  });

  test("keeps 50 fps while the colours drift @perf", async ({ page }) => {
    const item = await open(page, "colour-flow-text", "fill=mesh");
    const speed = await speedWhilePlaying(item, { while: "animations" });
    expect(speed.fps).toBeGreaterThanOrEqual(50);
    expect(speed.longest).toBeLessThanOrEqual(50);
  });
});

test.describe("US-MOT-24 text-trace", () => {
  test("shows the outline before the fill, and ends as plain filled text", async ({ page }) => {
    const item = await open(page, "text-trace", "fill=false");
    await expect
      .poll(() =>
        item.evaluate((root) =>
          root
            .getAnimations({ subtree: true })
            .some((animation) => animation.playState === "running"),
        ),
      )
      .toBe(false);
    const outline = await patches(item, 48, 24);
    const plain = await item.evaluateHandle((root) => {
      for (const part of root.querySelectorAll("svg")) part.style.visibility = "hidden";
      return root;
    });
    // Without the outlines nothing is left, so what showed was the outlines.
    const empty = await patches(item, 48, 24);
    await plain.dispose();
    expect(apart(outline, empty)).toBeGreaterThan(1);
    const filled = await open(page, "text-trace");
    await expect
      .poll(async () => apart(empty, await patches(filled, 48, 24)))
      .toBeGreaterThan(apart(outline, empty) * 1.5);
  });

  test("opens only the letters near the pointer with trigger=hover", async ({ page }) => {
    const item = await open(page, "text-trace", "trigger=hover");
    const first = item.locator("[data-letter]").first();
    const last = item.locator("[data-letter]").last();
    await first.hover();
    await expect(first).toHaveAttribute("data-open", "");
    await expect(first.locator("[data-part=ink]")).toHaveCSS("opacity", "0");
    await expect(last.locator("[data-part=ink]")).toHaveCSS("opacity", "1");
    await page.mouse.move(0, 0);
    await expect(first.locator("[data-part=ink]")).toHaveCSS("opacity", "1");
  });
});

test.describe("US-MOT-24 kolam-underline", () => {
  test("is as wide as its word, and is drawn again to a new width", async ({ page }) => {
    const item = await open(page, "kolam-underline");
    const gap = () =>
      item.evaluate((root) => {
        const line = root.querySelector("path") as SVGPathElement;
        return Math.abs(line.getBBox().width - (root as HTMLElement).offsetWidth);
      });
    await expect.poll(gap).toBeLessThan(4);
    const before = await item.evaluate((root) => (root as HTMLElement).offsetWidth);
    await item.evaluate((root) => {
      (root as HTMLElement).style.fontSize = "2em";
    });
    expect(await item.evaluate((root) => (root as HTMLElement).offsetWidth)).toBeGreaterThan(
      before,
    );
    await expect.poll(gap).toBeLessThan(6);
  });

  test("takes no room of its own", async ({ page }) => {
    const item = await open(page, "kolam-underline", "variant=circle");
    await expect(item.locator("svg")).toBeAttached();
    const height = () =>
      item.evaluate((root) => root.parentElement?.getBoundingClientRect().height);
    const before = await height();
    await item.locator("svg").evaluate((art) => {
      art.style.display = "none";
    });
    expect(await height()).toBe(before);
  });
});
