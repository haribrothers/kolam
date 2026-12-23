import { expect, test } from "@playwright/test";
import { openAnimation } from "./support/animation-playground";
import { expectChanged, expectDrawn, expectSameAgain, stillPicture } from "./support/drawn-stage";
import { speedWhilePlaying } from "./support/speed";
import { boxOf, dragBy, expectFingerScrollsPage, inStage } from "./support/stage-scroll";

/** The model stage and the kolam in 3D: turning by hand, by keys and by button, zoom and scroll. */

/** A model that moves only when it is asked to, so one picture can be compared with another. */
const resting = "autoRotate=false&float=0&lean=0&intro=none";

test.describe("US-MOT-45 Model stage", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test("the model turns by itself until it is paused", async ({ page }) => {
    await openAnimation(page, "/effects/model-stage");
    const item = inStage(page, "model-stage");
    await expectDrawn(item);
    const stage = item.getByRole("img", { name: "Brass oil lamp with four wicks" });
    await expectChanged(stage, await stage.screenshot());
    await item.getByRole("button", { name: "Pause" }).click();
    await expect(item.getByRole("button", { name: "Play" })).toBeVisible();
    await openAnimation(page, "/effects/model-stage?float=0&lean=0&intro=none");
    await expectDrawn(item);
    await item.getByRole("button", { name: "Pause" }).click();
    await stillPicture(stage);
  });

  test("a drag, the arrow keys and the buttons turn it, and Reset view brings the first view back", async ({
    page,
  }) => {
    await openAnimation(page, `/effects/model-stage?${resting}`);
    const item = inStage(page, "model-stage");
    await expectDrawn(item);
    const stage = item.getByRole("img");
    const first = await stillPicture(stage);
    const reset = item.getByRole("button", { name: "Reset view" });
    const back = async () => {
      await reset.click();
      // The pointer and the focus ring are off the stage, as they were in the first picture.
      await page.mouse.move(2, 2);
      await expectSameAgain(stage, first);
    };

    await dragBy(page, stage, 120);
    await page.mouse.move(2, 2);
    await expectChanged(stage, first);
    await back();

    await stage.focus();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowUp");
    await reset.focus();
    await expectChanged(stage, first);
    await back();

    await item.getByRole("button", { name: "Rotate right" }).click();
    await expectChanged(stage, first);
    await stage.dblclick();
    await reset.focus();
    await page.mouse.move(2, 2);
    await expectSameAgain(stage, first);
  });

  test("with zoom, the wheel zooms only with Ctrl held, and scrolls the page without it", async ({
    page,
  }) => {
    await openAnimation(page, `/effects/model-stage?${resting}&zoom=true`);
    const item = inStage(page, "model-stage");
    await expectDrawn(item);
    const stage = item.getByRole("img");
    const first = await stillPicture(stage);
    await stage.hover();
    const scrolled = () => page.evaluate(() => window.scrollY);
    const top = await scrolled();
    await page.keyboard.down("Control");
    await page.mouse.wheel(0, -200);
    await page.keyboard.up("Control");
    await expectChanged(stage, first);
    expect(await scrolled()).toBe(top);
    await page.mouse.wheel(0, 300);
    await expect.poll(scrolled).toBeGreaterThan(top + 100);
  });

  test("with zoom, its buttons make the model larger and smaller again", async ({ page }) => {
    await openAnimation(page, `/effects/model-stage?${resting}&zoom=true`);
    const item = inStage(page, "model-stage");
    await expectDrawn(item);
    const stage = item.getByRole("img");
    const first = await stillPicture(stage);
    await item.getByRole("button", { name: "Zoom in" }).click();
    await expectChanged(stage, first);
    await item.getByRole("button", { name: "Zoom out" }).click();
    await expectSameAgain(stage, first);
  });

  test("the four rooms each light it in their own way", async ({ page }) => {
    const seen: Buffer[] = [];
    for (const light of ["studio", "dawn", "dusk", "lamp"]) {
      await openAnimation(page, `/effects/model-stage?${resting}&light=${light}`);
      const item = inStage(page, "model-stage");
      await expectDrawn(item);
      const picture = await stillPicture(item.getByRole("img"));
      expect(
        seen.some((other) => other.equals(picture)),
        light,
      ).toBe(false);
      seen.push(picture);
    }
  });

  test("nothing it needs comes from another site", async ({ page, baseURL }) => {
    const elsewhere: string[] = [];
    page.on("request", (request) => {
      const url = new URL(request.url());
      if (/^https?:$/.test(url.protocol) && url.hostname !== new URL(baseURL ?? "").hostname)
        elsewhere.push(request.url());
    });
    await openAnimation(page, "/effects/model-stage?light=lamp");
    await expectDrawn(inStage(page, "model-stage"));
    expect(elsewhere).toEqual([]);
  });

  test("a stage with focus shows its ring", async ({ page }) => {
    for (const name of ["model-stage", "kolam-3d", "particle-morph"]) {
      await openAnimation(page, `/effects/${name}`);
      const item = inStage(page, name);
      await expectDrawn(item);
      const stage = item.getByRole("img");
      await stage.focus();
      await page.keyboard.press("Shift+Tab");
      await page.keyboard.press("Tab");
      await expect(stage).toBeFocused();
      await expect
        .poll(() => stage.evaluate((node) => getComputedStyle(node).boxShadow), { message: name })
        .not.toBe("none");
    }
  });
});

test.describe("US-MOT-45 Kolam in 3D", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test("the line draws on, then the kolam turns slowly until it is paused", async ({ page }) => {
    await openAnimation(page, "/effects/kolam-3d");
    const item = inStage(page, "kolam-3d");
    await expectDrawn(item);
    const stage = item.getByRole("img", { name: "Sikku kolam" });
    await expectChanged(stage, await stage.screenshot());
    await item.getByRole("button", { name: "Pause" }).click();
    await stillPicture(stage);
  });

  test("a drag, the arrow keys and the buttons turn it", async ({ page }) => {
    await openAnimation(page, "/effects/kolam-3d?turn=still&intro=false");
    const item = inStage(page, "kolam-3d");
    await expectDrawn(item);
    const stage = item.getByRole("img");
    const right = item.getByRole("button", { name: "Rotate right" });
    let before = await stillPicture(stage);
    await dragBy(page, stage, 100);
    await expectChanged(stage, before);
    before = await stillPicture(stage);
    await stage.focus();
    await page.keyboard.press("ArrowLeft");
    await right.focus();
    await expectChanged(stage, before);
    before = await stillPicture(stage);
    await right.click();
    await expectChanged(stage, before);
  });
});

test.describe("US-MOT-45 The 3D scenes on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  for (const name of ["model-stage", "kolam-3d", "particle-morph"]) {
    test(`a finger that moves up over the ${name} scrolls the page`, async ({ page }) => {
      await openAnimation(page, `/effects/${name}`);
      const item = inStage(page, name);
      await expectDrawn(item);
      await expectFingerScrollsPage(page, item.getByRole("img"));
    });

    test(`the ${name} and its buttons fit the screen, at 44 px or more`, async ({ page }) => {
      await openAnimation(page, `/effects/${name}`);
      const item = inStage(page, name);
      await expectDrawn(item);
      const frame = await boxOf(item);
      expect(frame.x).toBeGreaterThanOrEqual(0);
      expect(frame.x + frame.width).toBeLessThanOrEqual(390);
      for (const button of await item.getByRole("button").all()) {
        const { width, height } = await boxOf(button);
        expect(Math.min(width, height)).toBeGreaterThanOrEqual(43.9);
      }
    });
  }
});

test.describe("US-MOT-45 Without movement", () => {
  test.use({ viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce" });

  test("with reduced motion the model's poster shows, and nothing is loaded to move it", async ({
    page,
  }) => {
    const models: string[] = [];
    page.on("request", (request) => {
      if (request.url().endsWith(".glb")) models.push(request.url());
    });
    await openAnimation(page, "/effects/model-stage");
    const item = inStage(page, "model-stage");
    await expect(item).toHaveAttribute("data-still", "");
    const poster = item.locator("img");
    await expect(poster).toBeVisible();
    await expect
      .poll(() => poster.evaluate((img: HTMLImageElement) => img.naturalWidth))
      .toBeGreaterThan(0);
    await stillPicture(item);
    expect(models).toEqual([]);
  });

  test("with reduced motion the kolam lies flat and still", async ({ page }) => {
    await openAnimation(page, "/effects/kolam-3d");
    const item = inStage(page, "kolam-3d");
    await expect(item.getByRole("img", { name: "Sikku kolam" }).locator("svg")).toBeVisible();
    await stillPicture(item);
  });
});

test.describe("US-MOT-45 Speed of the 3D scenes", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  for (const name of ["model-stage", "kolam-3d"]) {
    test(`the ${name} turns at 50 frames a second or more on a slow machine @perf`, async ({
      page,
    }) => {
      await openAnimation(page, `/effects/${name}`);
      const item = inStage(page, name);
      await expectDrawn(item);
      await page.mouse.move(2, 2);
      const { fps, longest } = await speedWhilePlaying(item, { while: '[data-state="ready"]' });
      expect(fps).toBeGreaterThanOrEqual(50);
      expect(longest).toBeLessThanOrEqual(50);
    });
  }
});
