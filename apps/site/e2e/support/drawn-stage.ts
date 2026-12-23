import { expect, type Locator } from "@playwright/test";

/** What a canvas shows, for the 3D effects: their movement is in the picture, not on the page. */

/** The scene has loaded and draws. */
export const expectDrawn = (item: Locator) =>
  expect(item.locator('[data-part="canvas"]')).toHaveAttribute("data-state", "ready", {
    timeout: 20_000,
  });

/** What an element shows right now. */
export const pictureOf = (element: Locator) => element.screenshot({ animations: "allow" });

/** Waits until an element shows the same picture twice running, and gives that picture. */
export async function stillPicture(element: Locator): Promise<Buffer> {
  let last = await pictureOf(element);
  await expect
    .poll(
      async () => {
        const now = await pictureOf(element);
        const same = now.equals(last);
        last = now;
        return same;
      },
      { timeout: 20_000 },
    )
    .toBe(true);
  return last;
}

/** Waits until an element shows something else than `before`. */
export const expectChanged = (element: Locator, before: Buffer) =>
  expect.poll(async () => (await pictureOf(element)).equals(before)).toBe(false);

/** Waits until an element shows `before` again. */
export const expectSameAgain = (element: Locator, before: Buffer) =>
  expect
    .poll(async () => (await pictureOf(element)).equals(before), { timeout: 20_000 })
    .toBe(true);
