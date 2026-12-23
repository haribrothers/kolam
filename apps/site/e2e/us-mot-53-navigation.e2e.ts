import { expect, type Locator, type Page, test } from "@playwright/test";
import { openAnimation } from "./support/animation-playground";

/** The navigation effects on their pages: where things are, what has focus and what fits. */

const stage = (page: Page) => page.getByTestId("playground-stage");
const bar = (page: Page) => stage(page).locator("[data-slot=nav-pill]");

/** Where the pill is cut from the row, in px from its left side: its two sides. */
const pillSpan = (page: Page) =>
  bar(page)
    .locator("[data-pill]")
    .evaluate((pill) => {
      const inset = /inset\(\S+ (\S+) \S+ ([^\s)]+)/.exec(getComputedStyle(pill).clipPath);
      const [to, from] = [inset?.[1], inset?.[2]].map((part) => Number.parseFloat(part ?? ""));
      return { left: from as number, right: pill.clientWidth - (to as number) };
    });
const spanOf = async (link: Locator) => {
  const span = await link.evaluate((one) => {
    const box = one.getBoundingClientRect();
    const row = (one.closest("ul") as Element).getBoundingClientRect();
    return { left: box.left - row.left, right: box.right - row.left };
  });
  return span;
};
const liesOn = (page: Page, link: Locator) =>
  expect
    .poll(async () => {
      const [pill, place] = [await pillSpan(page), await spanOf(link)];
      return Math.max(Math.abs(pill.left - place.left), Math.abs(pill.right - place.right));
    })
    .toBeLessThan(1);

test.describe("US-MOT-53 Nav pill", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test("the pill lies on the link under the pointer, then on the current page's", async ({
    page,
  }) => {
    await openAnimation(page, "/effects/nav-pill");
    const [first, last] = [bar(page).getByRole("link").first(), bar(page).getByRole("link").last()];
    await liesOn(page, first);
    const before = await bar(page).boundingBox();
    await last.hover();
    await liesOn(page, last);
    expect(await bar(page).boundingBox()).toEqual(before);
    await page.mouse.move(2, 2);
    await liesOn(page, first);
  });

  test("the pill follows Tab, and the link shows a focus ring", async ({ page }) => {
    await openAnimation(page, "/effects/nav-pill");
    await bar(page).getByRole("link").first().focus();
    await page.keyboard.press("Tab");
    const second = bar(page).getByRole("link").nth(1);
    await expect(second).toBeFocused();
    await liesOn(page, second);
    await expect(second).not.toHaveCSS("box-shadow", "none");
  });

  test("the liquid pill comes to rest on the link that is picked", async ({ page }) => {
    await openAnimation(page, "/effects/nav-pill?style=gooey");
    const last = bar(page).getByRole("link").last();
    await last.click();
    await expect(last).toHaveAttribute("aria-current", "page");
    await expect(bar(page).locator("[data-pill]")).not.toHaveAttribute("data-flowing");
    await liesOn(page, last);
  });

  test("the pill jumps under reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openAnimation(page, "/effects/nav-pill");
    const last = bar(page).getByRole("link").last();
    await last.hover();
    await liesOn(page, last);
    await expect(bar(page).locator("[data-pill]")).not.toHaveAttribute("data-animate");
  });
});

test.describe("US-MOT-53 Menu overlay", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });
  const menu = (page: Page) => stage(page).getByRole("button", { name: "Menu", exact: true });
  const dialog = (page: Page) => stage(page).getByRole("dialog");

  for (const style of ["list", "bubbles", "cards"]) {
    test(`${style} opens, keeps Tab inside, and gives focus back to Menu`, async ({ page }) => {
      await openAnimation(page, `/effects/menu-overlay?style=${style}`);
      const before = await menu(page).boundingBox();
      await menu(page).click();
      const close = dialog(page).getByRole("button", { name: "Close menu" });
      await expect(close).toBeFocused();
      // It takes the place of the button that opened it: both end at the same edge.
      const at = await close.boundingBox();
      const end = (box: typeof at) => (box?.x ?? 0) + (box?.width ?? 0);
      expect(Math.abs(end(at) - end(before))).toBeLessThan(1);
      await page.keyboard.press("Shift+Tab");
      await expect(dialog(page).getByRole("link").last()).toBeFocused();
      await page.keyboard.press("Tab");
      await expect(close).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(dialog(page)).toHaveCount(0);
      await expect(menu(page)).toBeFocused();
    });
  }

  test("the open list covers its room, and nothing in it is scrolled aside", async ({ page }) => {
    await openAnimation(page, "/effects/menu-overlay");
    await menu(page).click();
    const first = dialog(page).getByRole("link", { name: "Rooms" });
    await expect
      .poll(async () => {
        const [room, link] = [await dialog(page).boundingBox(), await first.boundingBox()];
        return (link?.x ?? 0) - (room?.x ?? 0);
      })
      .toBeLessThan(60);
    expect(await dialog(page).evaluate((room) => room.scrollLeft)).toBe(0);
  });

  test("the cards open when the bar is pointed at and close when it is left", async ({ page }) => {
    await openAnimation(page, "/effects/menu-overlay?style=cards&openOn=hover");
    await menu(page).hover();
    await expect(dialog(page).getByRole("link", { name: "Shore rooms" })).toBeVisible();
    await page.mouse.move(2, 2);
    await expect(dialog(page)).toHaveCount(0);
  });

  test("nothing slides under reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openAnimation(page, "/effects/menu-overlay");
    await menu(page).click();
    const names = await dialog(page).evaluate((room) =>
      room
        .getAnimations({ subtree: true })
        .map((animation) => (animation as CSSAnimation).animationName)
        .filter(Boolean),
    );
    for (const name of names) expect(name).toBe("kolam-menu-fade");
  });
});

test.describe("US-MOT-53 Navigation on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("the links fold into a Menu button with the same list, in reach of a finger", async ({
    page,
  }) => {
    await openAnimation(page, "/effects/nav-pill");
    const menu = bar(page).getByRole("button", { name: "Menu" });
    await menu.tap();
    await expect(menu).toHaveAttribute("aria-expanded", "true");
    const links = bar(page).getByRole("link");
    await expect(links).toHaveCount(4);
    for (const link of [menu, ...(await links.all())])
      expect((await link.boundingBox())?.height).toBeGreaterThanOrEqual(44);
    await page.keyboard.press("Escape");
    await expect(menu).toBeFocused();
    await expect(links).toHaveCount(0);
  });
});
