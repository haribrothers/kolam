import { expect, type Locator, type Page, test } from "@playwright/test";
import { openAnimation } from "./support/animation-playground";
import { onStage } from "./support/patches";
import { speedWhilePlaying } from "./support/speed";

async function open(page: Page, name: string, query = "") {
  await openAnimation(page, `/effects/${name}/playground?${query}`);
  const item = onStage(page, name);
  await expect(item).toBeVisible();
  return item;
}

/** Where the first copy of the text starts, in the path's units. */
const offset = (item: Locator) =>
  item
    .locator("textPath")
    .first()
    .evaluate((copy) => Number(copy.getAttribute("startOffset")));

test.describe("US-MOT-25 text-ring", () => {
  test("spaces its letters evenly all the way round", async ({ page }) => {
    const item = await open(page, "text-ring");
    const share = () =>
      item.evaluate((root) => {
        const words = [...root.querySelectorAll("text")].at(-1) as SVGTextElement;
        const rim = (root.querySelector("path") as SVGPathElement).getTotalLength();
        return words.getComputedTextLength() / rim;
      });
    await expect.poll(share).toBeGreaterThan(0.97);
    expect(await share()).toBeLessThanOrEqual(1.001);
  });

  test("keeps turning at 50 fps @perf", async ({ page }) => {
    const item = await open(page, "text-ring");
    const speed = await speedWhilePlaying(item, { while: "animations" });
    expect(speed.fps).toBeGreaterThanOrEqual(50);
    expect(speed.longest).toBeLessThanOrEqual(50);
  });
});

test.describe("US-MOT-25 text-along-path", () => {
  test("follows the hand along the path and eases back to its own speed", async ({ page }) => {
    const item = await open(
      page,
      "text-along-path",
      "loop=true&draggable=true&speed=slow&path=lotus",
    );
    const track = item.getByRole("slider");
    const at = async () => Number(await track.getAttribute("aria-valuenow"));
    // Two points a little apart on the path, as the page shows them.
    const [from, to] = await item
      .locator("path[data-band], g > path[id]")
      .first()
      .evaluate((way: SVGPathElement) => {
        const place = way.getScreenCTM();
        return [0.3, 0.36].map((share) => {
          const point = way
            .getPointAtLength(way.getTotalLength() * share)
            .matrixTransform(place ?? undefined);
          return { x: point.x, y: point.y };
        });
      });
    if (!from || !to) throw new Error("no path");
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await expect(track).toHaveAttribute("data-dragging", "");
    const before = await at();
    await page.mouse.move(to.x, to.y, { steps: 6 });
    await expect.poll(async () => ((await at()) - before + 100) % 100).toBeGreaterThanOrEqual(5);
    await page.mouse.up();
    await expect(track).not.toHaveAttribute("data-dragging", "");
    const after = await offset(item);
    await expect.poll(() => offset(item)).not.toBe(after);
  });

  for (const path of ["sikku", "lotus", "wave"]) {
    test(`weaves ${path}, one strand over the other at each crossing`, async ({ page }) => {
      const item = await open(page, "text-along-path", `path=${path}&band=true&repeat=true`);
      await expect(item.locator("[data-over]").first()).toBeAttached();
      // The letters on top are drawn just where the same letters lie on the whole path.
      const apart = await item.evaluate((root) => {
        const whole = root.querySelector("path[data-band]") as SVGPathElement;
        const length = whole.getTotalLength();
        const near = (point: DOMPoint) => {
          let least = Number.POSITIVE_INFINITY;
          for (let at = 0; at < 2000; at += 1) {
            const spot = whole.getPointAtLength((length * at) / 2000);
            least = Math.min(least, Math.hypot(spot.x - point.x, spot.y - point.y));
          }
          return least;
        };
        return [...root.querySelectorAll<SVGPathElement>("[data-over] > path[id]")].map((way) =>
          near(way.getPointAtLength(way.getTotalLength() / 2)),
        );
      });
      for (const distance of apart) expect(distance).toBeLessThan(1);
    });
  }

  test("stops for good with its pause button", async ({ page }) => {
    const item = await open(page, "text-along-path", "loop=true");
    const start = await offset(item);
    await expect.poll(() => offset(item)).not.toBe(start);
    await item.getByRole("button", { name: /^Pause/ }).click();
    await expect(async () => {
      const one = await offset(item);
      await page.waitForTimeout(200);
      expect(await offset(item)).toBe(one);
    }).toPass();
  });

  test("keeps the text at 4.5:1 on any band", async ({ page }) => {
    for (const color of ["accent", "%23ffe066", "%23101820"]) {
      const item = await open(page, "text-along-path", `band=true&bandColor=${color}`);
      await expect(item.locator("textPath").first()).toBeAttached();
      const contrast = await item.evaluate((root) => {
        const pen = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
        const light = (color: string) => {
          if (!pen) return 0;
          pen.fillStyle = color;
          pen.fillRect(0, 0, 1, 1);
          const [red = 0, green = 0, blue = 0] = [...pen.getImageData(0, 0, 1, 1).data].map(
            (part) => {
              const share = part / 255;
              return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
            },
          );
          return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
        };
        const band = root.querySelector("[data-band]") as Element;
        const words = root.querySelector("textPath")?.closest("text") as Element;
        const pair = [light(getComputedStyle(band).stroke), light(getComputedStyle(words).fill)];
        const [low = 0, high = 0] = pair.sort((a, b) => a - b);
        return (high + 0.05) / (low + 0.05);
      });
      expect(contrast, color).toBeGreaterThanOrEqual(4.5);
    }
  });

  test("keeps 50 fps as it travels @perf", async ({ page }) => {
    const item = await open(page, "text-along-path", "preset=temple-ribbon");
    // It is moved by script, so the item itself counts as playing.
    const speed = await speedWhilePlaying(item, { while: "[data-slot=text-along-path]" });
    expect(speed.fps).toBeGreaterThanOrEqual(50);
    expect(speed.longest).toBeLessThanOrEqual(50);
  });
});

test.describe("US-MOT-25 layered-text", () => {
  const lean = (item: Locator) =>
    item
      .locator("> span")
      .evaluate((stack) => (stack as HTMLElement).style.getPropertyValue("--k-x"));

  test("shifts its layers toward the pointer and keeps its room", async ({ page }) => {
    const item = await open(page, "layered-text");
    const rest = await lean(item);
    const room = await item.evaluate((root) => [
      (root as HTMLElement).offsetWidth,
      (root as HTMLElement).offsetHeight,
    ]);
    const far = () =>
      item.evaluate((root) => {
        const deepest = root.querySelector("[data-layer]")?.getBoundingClientRect();
        const word = root.querySelector("span > span:last-child")?.getBoundingClientRect();
        const middle = (box?: DOMRect) => (box ? box.left + box.width / 2 : 0);
        return middle(word) - middle(deepest);
      });
    const box = await item.boundingBox();
    if (!box) throw new Error("no box");
    await page.mouse.move(box.x + box.width * 0.95, box.y + box.height / 2);
    await expect.poll(far).toBeGreaterThan(1);
    await page.mouse.move(box.x + box.width * 0.05, box.y + box.height / 2);
    await expect.poll(far).toBeLessThan(-1);
    expect(
      await item.evaluate((root) => [
        (root as HTMLElement).offsetWidth,
        (root as HTMLElement).offsetHeight,
      ]),
    ).toEqual(room);
    await page.mouse.move(0, 0);
    await expect.poll(() => lean(item)).toBe(rest);
  });

  test.describe("on touch", () => {
    test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 800 } });

    test("stays at rest when tapped", async ({ page }) => {
      const item = await open(page, "layered-text");
      const rest = await lean(item);
      await item.tap();
      expect(await lean(item)).toBe(rest);
    });
  });
});
