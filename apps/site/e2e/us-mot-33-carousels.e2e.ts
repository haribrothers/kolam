import { expect, type Page, test } from "@playwright/test";
import { openAnimation } from "./support/animation-playground";
import { speedWhilePlaying } from "./support/speed";
import { boxOf, dragBy, expectFingerScrollsPage, inStage } from "./support/stage-scroll";

/** The ring, the cover rail and the depth rail: hands, keys, buttons, autoplay and dialogs. */

const cards = (page: Page, name: string) =>
  inStage(page, name).getByRole("group", { name: "Cards" });
const front = (page: Page, name: string) =>
  cards(page, name).locator("[aria-roledescription=card][data-front]");
const said = (page: Page, name: string) => inStage(page, name).locator("[aria-live=polite]");
const at = (place: number) => new RegExp(`^${place} of `);

/** How far the front card's middle is from the middle of the carousel, in px. */
const offCentre = async (page: Page, name: string) => {
  const [card, stage] = [await boxOf(front(page, name)), await boxOf(cards(page, name))];
  return Math.abs(card.x + card.width / 2 - stage.x - stage.width / 2);
};

test.describe("US-MOT-33 Carousels in 3D", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test("the ring follows the hand and lands with a card in front, thrown or let go", async ({
    page,
  }) => {
    await openAnimation(page, "/effects/ring-carousel?autoplay=off&intro=none");
    await expect(front(page, "ring-carousel")).toHaveAttribute("aria-label", at(1));
    await dragBy(page, cards(page, "ring-carousel"), -220);
    await expect(front(page, "ring-carousel")).toHaveAttribute("aria-label", at(2));
    await expect.poll(() => offCentre(page, "ring-carousel")).toBeLessThan(2);
    await dragBy(page, cards(page, "ring-carousel"), -160, false);
    await expect(front(page, "ring-carousel")).not.toHaveAttribute("aria-label", at(2));
    await expect.poll(() => offCentre(page, "ring-carousel")).toBeLessThan(2);
  });

  test("clicking a side card of the ring brings it to the front", async ({ page }) => {
    await openAnimation(page, "/effects/ring-carousel?autoplay=off&intro=none");
    const beside = await boxOf(cards(page, "ring-carousel").getByRole("group", { name: at(2) }));
    await page.mouse.click(beside.x + beside.width / 2, beside.y + beside.height / 2);
    await expect(front(page, "ring-carousel")).toHaveAttribute("aria-label", at(2));
  });

  for (const name of ["ring-carousel", "cover-rail", "depth-rail"]) {
    const still = name === "ring-carousel" ? "?autoplay=off&intro=none" : "?autoplay=false";

    test(`the arrow keys, Home and End move ${name}, and the new card is announced`, async ({
      page,
    }) => {
      await openAnimation(page, `/effects/${name}${still}`);
      await cards(page, name).focus();
      await page.keyboard.press("Home");
      await expect(front(page, name)).toHaveAttribute("aria-label", at(1));
      await page.keyboard.press("ArrowRight");
      await expect(front(page, name)).toHaveAttribute("aria-label", at(2));
      await expect(said(page, name)).toHaveText(/^2 of \d+: .+/);
      await page.keyboard.press("End");
      const count = await cards(page, name).locator("[aria-roledescription=card]").count();
      await expect(front(page, name)).toHaveAttribute("aria-label", `${count} of ${count}`);
    });

    test(`the buttons step ${name}, and Next goes the other way round in RTL`, async ({ page }) => {
      await openAnimation(page, `/effects/${name}${still}&stage-dir=rtl`);
      await cards(page, name).focus();
      await page.keyboard.press("Home");
      const second = cards(page, name).getByRole("group", { name: at(2) });
      // In right-to-left text the next card waits on the left.
      await expect
        .poll(async () => (await boxOf(second)).x - (await boxOf(front(page, name))).x)
        .toBeLessThan(0);
      await inStage(page, name).getByRole("button", { name: "Next card" }).click();
      await expect(front(page, name)).toHaveAttribute("aria-label", at(2));
      await inStage(page, name).getByRole("button", { name: "Previous card" }).click();
      await expect(front(page, name)).toHaveAttribute("aria-label", at(1));
    });

    test(`autoplay of ${name} has a pause button, and waits while it is hovered or focused`, async ({
      page,
    }) => {
      await openAnimation(
        page,
        `/effects/${name}?autoplay=${name === "ring-carousel" ? "drift" : "true"}`,
      );
      await page.mouse.move(2, 2);
      const item = inStage(page, name);
      await expect(item).toHaveAttribute("data-playing", "");
      await cards(page, name).hover();
      await expect(item).not.toHaveAttribute("data-playing");
      await page.mouse.move(2, 2);
      await expect(item).toHaveAttribute("data-playing", "");
      await item.getByRole("button", { name: "Pause" }).click();
      await page.mouse.move(2, 2);
      await expect(item.getByRole("button", { name: "Play" })).toBeVisible();
      await expect(item).not.toHaveAttribute("data-playing");
    });

    test(`under reduced motion ${name} is a flat row that doesn't play`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await openAnimation(page, `/effects/${name}`);
      const item = inStage(page, name);
      await expect(item).toHaveAttribute("data-still", "");
      await expect(item).not.toHaveAttribute("data-playing");
      await expect(item.getByRole("button", { name: "Pause" })).toHaveCount(0);
      const flat = await cards(page, name)
        .locator("[aria-roledescription=card]")
        .evaluateAll((all) =>
          all.every((one) => new DOMMatrix(getComputedStyle(one).transform).is2D),
        );
      expect(flat).toBe(true);
    });
  }

  test("a sideways scroll moves the cover rail, which lands on a card", async ({ page }) => {
    await openAnimation(page, "/effects/cover-rail");
    const first = await front(page, "cover-rail").getAttribute("aria-label");
    await cards(page, "cover-rail").hover();
    await page.mouse.wheel(240, 0);
    await expect(front(page, "cover-rail")).not.toHaveAttribute("aria-label", first ?? "");
    await expect.poll(() => offCentre(page, "cover-rail")).toBeLessThan(2);
  });

  test("with openOnClick the centre card opens in a dialog, and focus comes back to it", async ({
    page,
  }) => {
    await openAnimation(page, "/effects/cover-rail?openOnClick=true");
    const open = front(page, "cover-rail").getByRole("button", { name: /^Open / });
    await open.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(open).toBeFocused();
  });

  test("the depth rail's dots go straight to a card, and it can be dragged", async ({ page }) => {
    await openAnimation(page, "/effects/depth-rail");
    const item = inStage(page, "depth-rail");
    await item.getByRole("button", { name: "Card 3", exact: true }).click();
    await expect(front(page, "depth-rail")).toHaveAttribute("aria-label", at(3));
    await expect(item.getByRole("button", { name: "Card 3", exact: true })).toHaveAttribute(
      "aria-current",
      "true",
    );
    await dragBy(page, cards(page, "depth-rail"), -240, false);
    await expect(front(page, "depth-rail")).not.toHaveAttribute("aria-label", at(3));
  });

  test("the drifting ring keeps 50 fps with no long task @perf", async ({ page }) => {
    await openAnimation(page, "/effects/ring-carousel");
    await page.mouse.move(2, 2);
    await expect(inStage(page, "ring-carousel")).toHaveAttribute("data-playing", "");
    const speed = await speedWhilePlaying(inStage(page, "ring-carousel"), {
      while: "[data-playing]",
    });
    expect.soft(speed.fps, "frames a second").toBeGreaterThanOrEqual(50);
    expect.soft(speed.longest, "the longest task, in ms").toBeLessThanOrEqual(50);
  });
});

test.describe("US-MOT-33 on a touch screen", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("the ring shows five cards at most", async ({ page }) => {
    await openAnimation(page, "/effects/ring-carousel?autoplay=off&intro=none");
    await expect
      .poll(() =>
        cards(page, "ring-carousel")
          .locator("[aria-roledescription=card]")
          .evaluateAll(
            (all) => all.filter((one) => getComputedStyle(one).visibility === "visible").length,
          ),
      )
      .toBeLessThanOrEqual(5);
  });

  for (const name of ["ring-carousel", "cover-rail", "depth-rail"]) {
    test(`a finger that moves up over ${name} scrolls the page`, async ({ page }) => {
      await openAnimation(page, `/effects/${name}`);
      await expectFingerScrollsPage(page, cards(page, name));
    });
  }
});
