import { expect, type Page, test } from "@playwright/test";
import { openAnimation } from "./support/animation-playground";
import { speedWhilePlaying } from "./support/speed";
import {
  boxOf,
  inStage,
  scrollStageTo,
  scrollStageUntil,
  stageScroll,
  withoutTimelines,
} from "./support/stage-scroll";

/** The progress line, sticky reveal, scroll cards and horizontal scroll, scrolled in a preview. */

const middleOf = (page: Page, name: string) => inStage(page, name).locator("li");

/** How much of the progress line is filled, 0 to 1. */
const filled = async (page: Page) => {
  const line = inStage(page, "scroll-progress");
  const [whole, fill] = [await boxOf(line), await boxOf(line.locator("span > span").first())];
  return (fill.x + fill.width - whole.x) / whole.width;
};

const readTo = (page: Page, share: number) =>
  stageScroll(page)
    .getByRole("region")
    .evaluate((box, to) => {
      box.scrollTop = (box.scrollHeight - box.clientHeight) * to;
    }, share);

for (const timelines of [true, false]) {
  test.describe(`US-MOT-35 ${timelines ? "with" : "without"} scroll-driven animations`, () => {
    test.use({ viewport: { width: 1440, height: 1000 } });
    test.beforeEach(async ({ page }) => {
      if (!timelines) await withoutTimelines(page);
    });

    test("the line grows with how far its box has been read", async ({ page }) => {
      await openAnimation(page, "/effects/scroll-progress");
      await expect.poll(() => filled(page)).toBeLessThan(0.02);
      await readTo(page, 0.5);
      await expect.poll(() => filled(page)).toBeCloseTo(0.5, 1);
      await readTo(page, 1);
      await expect.poll(() => filled(page)).toBeGreaterThan(0.98);
    });

    test("cards pin 12 px apart and the covered ones shrink", async ({ page }) => {
      await openAnimation(page, "/effects/scroll-cards");
      const cards = middleOf(page, "scroll-cards");
      const width = (await boxOf(cards.first().locator("> div"))).width;
      // Scrolled until the third card would stand near the top, it is pinned under the first two.
      await scrollStageUntil(page, inStage(page, "scroll-cards"));
      const step = (await boxOf(cards.nth(1))).height + 40;
      await stageScroll(page).evaluate((box, by) => {
        box.scrollTop += by;
      }, step * 2);
      await expect
        .poll(async () => (await boxOf(cards.nth(1))).y - (await boxOf(cards.nth(0))).y)
        .toBeCloseTo(12, 0);
      await expect
        .poll(async () => (await boxOf(cards.first().locator("> div"))).width / width)
        .toBeLessThan(0.97);
    });

    test("the row moves sideways as the page goes down and ends at its last panel", async ({
      page,
    }) => {
      await openAnimation(page, "/effects/horizontal-scroll");
      const row = inStage(page, "horizontal-scroll");
      const panels = row.locator("li");
      await scrollStageUntil(page, row);
      const before = await boxOf(panels.first());
      await stageScroll(page).evaluate((box) => {
        box.scrollTop += 200;
      });
      await expect
        .poll(async () => before.x - (await boxOf(panels.first())).x)
        .toBeCloseTo(200, -1);
      const height = (await boxOf(row)).height;
      await scrollStageUntil(page, row, (await boxOf(stageScroll(page))).height - height);
      const [last, view] = [await boxOf(panels.last()), await boxOf(row)];
      expect(view.x + view.width - last.x - last.width).toBeCloseTo(24, -1);
    });
  });
}

test.describe("US-MOT-35 Scroll stories", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test("the pile lets go all together, with no card moving against another", async ({ page }) => {
    await openAnimation(page, "/effects/scroll-cards");
    await scrollStageTo(page, 0);
    const apart = await stageScroll(page).evaluate(async (box) => {
      const cards = [...box.querySelectorAll("[data-slot=scroll-cards] > li")];
      const tops = () => cards.map((card) => card.getBoundingClientRect().top);
      const most = box.scrollHeight - box.clientHeight;
      let jump = 0;
      let last = tops();
      for (let to = 8; to <= most; to += 8) {
        box.scrollTop = to;
        await new Promise((done) => requestAnimationFrame(done));
        const now = tops();
        // A card stays or goes up with the page; it never goes further or comes back down.
        for (const [at, top] of now.entries()) {
          const moved = (last[at] ?? top) - top;
          jump = Math.max(jump, moved - 8, -moved);
        }
        last = now;
      }
      return jump;
    });
    expect(apart).toBeLessThanOrEqual(1);
  });

  test("the arrow keys move the row panel by panel, and End goes to the last", async ({ page }) => {
    await openAnimation(page, "/effects/horizontal-scroll");
    const row = inStage(page, "horizontal-scroll");
    await scrollStageUntil(page, row);
    const region = row.getByRole("group", { name: /use the arrow keys/ });
    await region.focus();
    const before = await boxOf(row.locator("li").first());
    await page.keyboard.press("ArrowRight");
    await expect
      .poll(async () => before.x - (await boxOf(row.locator("li").first())).x)
      .toBeGreaterThan(before.width * 0.9);
    await page.keyboard.press("End");
    const view = await boxOf(row);
    await expect
      .poll(async () => {
        const last = await boxOf(row.locator("li").last());
        return last.x + last.width;
      })
      .toBeLessThanOrEqual(view.x + view.width + 1);
  });

  test("the pinned media changes to the step in the middle, whose words are at full strength", async ({
    page,
  }) => {
    await openAnimation(page, "/effects/sticky-reveal");
    const reveal = inStage(page, "sticky-reveal");
    const steps = reveal.locator("ol > li");
    const half = (await boxOf(stageScroll(page))).height / 2;
    for (const at of [0, 1, 2]) {
      const tall = (await boxOf(steps.nth(at))).height;
      await scrollStageUntil(page, steps.nth(at), half - tall / 2);
      await expect(steps.nth(at)).toHaveAttribute("data-current", "");
      await expect(reveal.locator("[data-place]").nth(at)).toHaveAttribute("data-place", "now");
      await expect(reveal.locator("[data-place=now]")).toHaveCount(1);
    }
  });

  test("under reduced motion the cards and the row are plain lists", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const name of ["scroll-cards", "horizontal-scroll"]) {
      await openAnimation(page, `/effects/${name}`);
      const item = inStage(page, name);
      await expect(item).toHaveAttribute("data-still", "");
      const panels = item.locator("li");
      const [first, second] = [await boxOf(panels.nth(0)), await boxOf(panels.nth(1))];
      expect(second.x).toBeCloseTo(first.x, 0);
      expect(second.y).toBeGreaterThanOrEqual(first.y + first.height);
      expect(await panels.first().evaluate((one) => getComputedStyle(one).position)).not.toBe(
        "sticky",
      );
    }
  });

  for (const name of ["scroll-cards", "horizontal-scroll"]) {
    test(`${name} keeps 50 fps while it is scrolled @perf`, async ({ page }) => {
      await openAnimation(page, `/effects/${name}`);
      const box = stageScroll(page);
      // Scrolls down and up again for longer than it is measured.
      await box.evaluate((node) => {
        const start = performance.now();
        const most = node.scrollHeight - node.clientHeight;
        node.dataset.scrolling = "";
        const step = (now: number) => {
          const share = ((now - start) / 3000) % 2;
          node.scrollTop = most * (share > 1 ? 2 - share : share);
          if (now - start < 8000) requestAnimationFrame(step);
          else delete node.dataset.scrolling;
        };
        requestAnimationFrame(step);
      });
      const speed = await speedWhilePlaying(box, { while: "[data-scrolling]" });
      expect.soft(speed.fps, "frames a second").toBeGreaterThanOrEqual(50);
      expect.soft(speed.longest, "the longest task, in ms").toBeLessThanOrEqual(50);
    });
  }
});

test.describe("US-MOT-35 under 1024 px", () => {
  test.use({ viewport: { width: 768, height: 1000 } });

  test("each step shows its own media above it and nothing is pinned", async ({ page }) => {
    await openAnimation(page, "/effects/sticky-reveal");
    const reveal = inStage(page, "sticky-reveal");
    await expect(reveal.locator("[data-place]").first()).toBeHidden();
    const step = reveal.locator("ol > li").first();
    const [media, words] = [
      await boxOf(step.locator("> div").first()),
      await boxOf(step.locator("> div").last()),
    ];
    expect(media.height).toBeGreaterThan(60);
    expect(words.y).toBeGreaterThanOrEqual(media.y + media.height);
  });
});
