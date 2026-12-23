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
