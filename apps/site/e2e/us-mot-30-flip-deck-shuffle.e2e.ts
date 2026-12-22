import { expect, type Locator, type Page, test } from "@playwright/test";
import { openAnimation } from "./support/animation-playground";
import { speedWhilePlaying } from "./support/speed";

/** Flip card, card deck and card shuffle on their pages: drags, flicks, keys, autoplay, scrolling. */

const stage = (page: Page) => page.getByTestId("playground-stage");
const item = (page: Page, name: string) => stage(page).locator(`[data-slot=${name}]`).first();
const front = (page: Page, name: string) => item(page, name).locator("[data-front]");
const said = (page: Page, name: string) => item(page, name).locator("[aria-live=polite]");

/** Drags from the middle of an element with the mouse; `hold` rests before letting go. */
async function drag(page: Page, element: Locator, dx: number, hold = true) {
  const box = await element.boundingBox();
  if (!box) throw new Error("The card isn't on the page.");
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + dx, y, { steps: 10 });
  if (hold) {
    // A hand that has come to rest throws nothing: its last moves are too long ago to count.
    await page.evaluate(() => new Promise((done) => setTimeout(done, 150)));
    await page.mouse.move(x + dx, y + 1);
  }
  await page.mouse.up();
}

/** Moves a finger up the screen from the middle of an element, as someone scrolling does. */
async function scrollFrom(page: Page, element: Locator, by: number) {
  const box = await element.boundingBox();
  if (!box) throw new Error("The card isn't on the page.");
  const session = await page.context().newCDPSession(page);
  await session.send("Input.synthesizeScrollGesture", {
    x: box.x + box.width / 2,
    y: box.y + box.height / 2,
    yDistance: -by,
    gestureSourceType: "touch",
  });
  await session.detach();
}

test.describe("US-MOT-30 Flip, deck and shuffle", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test("the flip card turns with the hand, finishes past halfway and springs back before it", async ({
    page,
  }) => {
    await openAnimation(page, "/effects/flip-card");
    const flip = item(page, "flip-card");
    const width = (await flip.boundingBox())?.width ?? 0;
    await drag(page, flip, width * 0.3);
    await expect(flip).not.toHaveAttribute("data-flipped");
    await drag(page, flip, width * 0.75);
    await expect(flip).toHaveAttribute("data-flipped", "");
  });

  test("the flip card's focus goes to the side that comes round, and only that side is in the Tab order", async ({
    page,
  }) => {
    await openAnimation(page, "/effects/flip-card");
    const flip = item(page, "flip-card");
    await flip.getByRole("button", { name: "Turn to the back" }).focus();
    await page.keyboard.press("Enter");
    await expect(flip.getByRole("button", { name: "Turn to the front" })).toBeFocused();
    await expect(flip.locator("[data-face=front]")).toHaveAttribute("inert", "");
    await page.keyboard.press("Tab");
    await expect(flip.locator("[data-face=back] a")).toBeFocused();
  });

  test("a card dragged past 120 px flies off and goes to the back; a shorter drag brings it home", async ({
    page,
  }) => {
    await openAnimation(page, "/effects/card-deck?entrance=none");
    const first = await front(page, "card-deck").getAttribute("aria-label");
    await drag(page, front(page, "card-deck"), 90);
    await expect(front(page, "card-deck")).toHaveAttribute("aria-label", first ?? "");
    await drag(page, front(page, "card-deck"), 160);
    await expect(front(page, "card-deck")).toHaveAttribute("aria-label", "2 of 5");
    await expect(said(page, "card-deck")).toHaveText("Card 2 of 5");
  });

  test("the arrow keys and buttons change the front card, the other way round in RTL", async ({
    page,
  }) => {
    await openAnimation(page, "/effects/card-deck?entrance=none&stage-dir=rtl");
    await item(page, "card-deck").getByRole("button", { name: "Next card" }).click();
    await expect(said(page, "card-deck")).toHaveText("Card 2 of 5");
    await page.keyboard.press("ArrowLeft");
    await expect(said(page, "card-deck")).toHaveText("Card 3 of 5");
    await page.keyboard.press("ArrowRight");
    await expect(said(page, "card-deck")).toHaveText("Card 2 of 5");
  });

  test("hovering a card of the fan pushes its neighbours aside", async ({ page }) => {
    await openAnimation(page, "/effects/card-deck?layout=fan&entrance=none");
    const cards = item(page, "card-deck").getByRole("group");
    const lefts = () =>
      cards.evaluateAll((all) =>
        all.map((one) => new DOMMatrix(getComputedStyle(one).transform).m41),
      );
    const before = await lefts();
    await cards.nth(2).focus();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Shift+Tab");
    await expect(cards.nth(2)).toHaveAttribute("data-raised", "");
    await expect
      .poll(async () => Math.abs(((await lefts())[1] ?? 0) - (before[1] ?? 0)))
      .toBeGreaterThan(10);
    await expect
      .poll(async () => Math.abs(((await lefts())[3] ?? 0) - (before[3] ?? 0)))
      .toBeGreaterThan(10);
  });

  test("the shuffle brings the next card forward by itself, and holds while it is hovered", async ({
    page,
  }) => {
    await openAnimation(page, "/effects/card-shuffle?interval=2000");
    await page.mouse.move(2, 2);
    const shuffle = item(page, "card-shuffle");
    await expect(shuffle).toHaveAttribute("data-playing", "");
    await expect(front(page, "card-shuffle")).not.toHaveAttribute("aria-label", /^1 of/, {
      timeout: 8000,
    });
    await front(page, "card-shuffle").hover();
    await expect(shuffle).not.toHaveAttribute("data-playing");
    await page.mouse.move(2, 2);
    await shuffle.getByRole("button", { name: "Pause" }).click();
    await expect(shuffle.getByRole("button", { name: "Play" })).toBeVisible();
    await expect(shuffle).not.toHaveAttribute("data-playing");
  });

  test("under reduced motion the shuffle doesn't play, and cards change with a fade alone", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openAnimation(page, "/effects/card-shuffle");
    const shuffle = item(page, "card-shuffle");
    await expect(shuffle).toHaveAttribute("data-still", "");
    await expect(shuffle).not.toHaveAttribute("data-playing");
    await expect(shuffle.getByRole("button", { name: "Pause" })).toHaveCount(0);
    const moved = await shuffle.evaluate((root) => {
      root.querySelector<HTMLElement>("[aria-label='Next card']")?.click();
      return new Promise<string[]>((done) =>
        requestAnimationFrame(() =>
          done(
            root
              .getAnimations({ subtree: true })
              .flatMap((one) => (one.effect as KeyframeEffect).getKeyframes())
              .flatMap((step) => (step.transform && step.transform !== "none" ? ["moves"] : [])),
          ),
        ),
      );
    });
    expect(moved).toEqual([]);
    await expect(front(page, "card-shuffle")).toHaveAttribute("aria-label", /^2 of/);
  });

  test("the shuffle keeps 50 fps as its cards change, with no long task @perf", async ({
    page,
  }) => {
    await openAnimation(page, "/effects/card-shuffle?interval=2000");
    const speed = await speedWhilePlaying(item(page, "card-shuffle"), {
      while: "animations",
      again: "[aria-label='Next card']",
    });
    expect.soft(speed.fps, "frames a second").toBeGreaterThanOrEqual(50);
    expect.soft(speed.longest, "the longest task, in ms").toBeLessThanOrEqual(50);
  });
});

test.describe("US-MOT-30 on a touch screen", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  for (const name of ["flip-card", "card-deck"]) {
    test(`a finger that moves up over ${name} scrolls the page`, async ({ page }) => {
      await openAnimation(page, `/effects/${name}`);
      await item(page, name).scrollIntoViewIfNeeded();
      const before = await page.evaluate(() => window.scrollY);
      await scrollFrom(page, item(page, name), 200);
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(before + 100);
    });
  }
});
