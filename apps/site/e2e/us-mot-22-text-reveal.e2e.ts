import { expect, type Page, test } from "@playwright/test";
import { openAnimation } from "./support/animation-playground";
import { onStage } from "./support/patches";

async function open(page: Page, name: string, query = "") {
  await openAnimation(page, `/effects/${name}/playground?${query}`);
  const item = onStage(page, name);
  await expect(item).toBeAttached();
  return item;
}

/** How bright each word is against the first and the last colour it can have, 0 to 1. */
const brightness = (page: Page) =>
  onStage(page, "scroll-text-reveal").evaluate((root) => {
    const pen = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    const light = (color: string) => {
      if (!pen) return 0;
      pen.fillStyle = color;
      pen.fillRect(0, 0, 1, 1);
      const [red = 0, green = 0, blue = 0] = pen.getImageData(0, 0, 1, 1).data;
      return red + green + blue;
    };
    const probe = document.createElement("span");
    root.append(probe);
    const token = (name: string) => {
      probe.style.color = `var(${name})`;
      return light(getComputedStyle(probe).color);
    };
    const [faint, full] = [token("--faint-foreground"), token("--foreground")];
    probe.remove();
    return [...root.querySelectorAll("[data-read-word]")].map(
      (word) => (light(getComputedStyle(word).color) - faint) / (full - faint),
    );
  });

/** Puts the paragraph's top at a share of its scroller's height. */
const scrollTo = (page: Page, share: number) =>
  onStage(page, "scroll-text-reveal").evaluate((root, share) => {
    let box = root.parentElement;
    while (box && !/auto|scroll/.test(getComputedStyle(box).overflowY)) box = box.parentElement;
    const scroller = box ?? document.scrollingElement;
    if (!scroller) return;
    const top = box ? box.getBoundingClientRect().top : 0;
    scroller.scrollTop += root.getBoundingClientRect().top - top - share * scroller.clientHeight;
  }, share);

const sum = (values: number[]) => values.reduce((all, value) => all + value, 0);

test.describe("US-MOT-22 split-reveal", () => {
  test("wraps where the same text would wrap unsplit, in the same room", async ({ page }) => {
    for (const by of ["word", "letter"]) {
      const item = await open(page, "split-reveal", `by=${by}`);
      const [split, whole] = await item.evaluate((root) => {
        const plain = root.cloneNode(false) as HTMLElement;
        plain.textContent = root.querySelector(".sr-only")?.textContent ?? "";
        plain.style.width = `${root.getBoundingClientRect().width + 1}px`;
        root.after(plain);
        const size = (element: Element) => {
          const range = document.createRange();
          range.selectNodeContents(element);
          const box = range.getBoundingClientRect();
          return [box.width, element.getBoundingClientRect().height];
        };
        const sizes = [size(root.querySelector("[aria-hidden]") ?? root), size(plain)];
        const height = [root.getBoundingClientRect().height, sizes[1]?.[1]];
        plain.remove();
        return [
          [sizes[0]?.[0], height[0]],
          [sizes[1]?.[0], height[1]],
        ];
      });
      expect(Math.abs(Number(split?.[0]) - Number(whole?.[0])), `${by}: width`).toBeLessThan(2);
      expect(Math.abs(Number(split?.[1]) - Number(whole?.[1])), `${by}: height`).toBeLessThan(1);
    }
  });

  test("reads left to right in a right-to-left page, as the unsplit text would", async ({
    page,
  }) => {
    const item = await open(page, "split-reveal", "by=letter&stage-dir=rtl");
    const lefts = await item
      .locator("[data-word]")
      .first()
      .locator("[data-letter]")
      .evaluateAll((letters) => letters.map((letter) => (letter as HTMLElement).offsetLeft));
    expect(lefts).toEqual([...lefts].sort((a, b) => a - b));
  });
});

test.describe("US-MOT-22 scroll-text-reveal", () => {
  test("brightens its words in reading order as it scrolls, and dims them on the way back", async ({
    page,
  }) => {
    await open(page, "scroll-text-reveal");
    await scrollTo(page, 0.6);
    await expect(async () => {
      const now = await brightness(page);
      expect(now[0]).toBeGreaterThan(0.9);
      expect(now.at(-1)).toBeLessThan(0.1);
      // No word is ahead of one before it.
      for (const [at, value] of now.entries())
        expect(value).toBeLessThanOrEqual((now[at - 1] ?? 1) + 0.02);
    }).toPass();
    const middle = sum(await brightness(page));
    await scrollTo(page, 0);
    await expect.poll(async () => (await brightness(page)).at(-1)).toBeGreaterThan(0.9);
    await scrollTo(page, 0.6);
    await expect.poll(async () => Math.abs(sum(await brightness(page)) - middle)).toBeLessThan(0.5);
  });

  test("follows the scroll by script where scroll timelines are missing", async ({ page }) => {
    await page.addInitScript(() => {
      const supports = CSS.supports.bind(CSS);
      CSS.supports = ((...query: [string]) =>
        !query.join(":").includes("animation-timeline") && supports(...query)) as never;
    });
    const item = await open(page, "scroll-text-reveal");
    await expect(item).toHaveAttribute("data-script", "");
    await scrollTo(page, 0.6);
    await expect.poll(async () => (await brightness(page))[0]).toBeGreaterThan(0.9);
    expect((await brightness(page)).at(-1)).toBeLessThan(0.1);
  });

  test("has every word bright from the start under reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page, "scroll-text-reveal");
    expect(Math.min(...(await brightness(page)))).toBeGreaterThan(0.98);
  });
});

test.describe("US-MOT-22 focus-text", () => {
  test("fits its brackets round the sharp word as they glide from one to the next", async ({
    page,
  }) => {
    const item = await open(page, "focus-text", "frame=true&loop=true&speed=slow");
    const gaps = () =>
      item.evaluate((root) => {
        const word = root.querySelector("[data-sharp]")?.getBoundingClientRect();
        const corners = [...(root.querySelector("[data-frame]")?.children ?? [])].map((corner) =>
          corner.getBoundingClientRect(),
        );
        const [first, , , last] = corners;
        if (!word || !first || !last) return undefined;
        return {
          word: root.querySelector("[data-sharp]")?.textContent,
          start: word.left - first.left,
          end: last.right - word.right,
        };
      });
    const fits = async (not?: string | null) => {
      let word: string | null | undefined;
      await expect(async () => {
        const now = await gaps();
        word = now?.word;
        expect(word).not.toBe(not);
        for (const gap of [now?.start, now?.end]) {
          expect(gap).toBeGreaterThan(0);
          expect(gap).toBeLessThan(16);
        }
      }).toPass({ intervals: [30], timeout: 10_000 });
      return word;
    };
    const first = await fits();
    await fits(first);
  });
});
