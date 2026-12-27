import { expect, type Page, test } from "@playwright/test";

// Rating is a radio group of stars: the pointer previews a score and lifts the star under it 2 px
// toward the pointer, a click picks it, the arrow keys step it, and read-only it is a picture.

async function preview(page: Page, primitives: string, query = "") {
  await page.goto(`/preview/rating?primitives=${primitives}${query}`);
  await expect(page.locator("main[data-ready]")).toBeVisible();
}

const fills = (page: Page, name: string) =>
  page
    .getByRole("radiogroup", { name })
    .locator("[data-slot=rating-star]")
    .evaluateAll((stars) =>
      stars.map((star) => {
        const [full, half] = [...star.querySelectorAll<HTMLElement>("[data-fill]")];
        if (Number(getComputedStyle(full as HTMLElement).opacity) > 0.5) return "full";
        if (Number(getComputedStyle(half as HTMLElement).opacity) > 0.5) return "half";
        return "none";
      }),
    );

for (const primitives of ["base-ui", "radix"]) {
  test.describe(`US-CMP-53 Rating (${primitives})`, () => {
    test("is a radio group named Rate this course with five stars and 3 stars checked", async ({
      page,
    }) => {
      await preview(page, primitives);
      const group = page.getByRole("radiogroup", { name: "Rate this course" });
      await expect(group.getByRole("radio")).toHaveCount(5);
      await expect(group.getByRole("radio", { name: "3 stars" })).toBeChecked();
      await expect(group.getByRole("radio", { name: "1 star", exact: true })).toBeVisible();
    });

    test("the pointer on the fourth star previews four, lifts it 2 px toward the pointer, and the value stays 3 until a click", async ({
      page,
    }) => {
      await preview(page, primitives);
      const group = page.getByRole("radiogroup", { name: "Rate this course" });
      const fourth = group.locator("[data-slot=rating-star]").nth(3);
      const box = await fourth.boundingBox();
      if (!box) throw new Error("no star");
      const resting = box.y;
      // Rest above the star's centre, so it lifts straight up.
      await page.mouse.move(box.x + box.width / 2, box.y + 1);
      await expect
        .poll(() => fills(page, "Rate this course"))
        .toEqual(["full", "full", "full", "full", "none"]);
      await expect
        .poll(async () => resting - ((await fourth.boundingBox())?.y ?? resting))
        .toBeCloseTo(2, 0);
      await expect(group.getByRole("radio", { name: "3 stars" })).toBeChecked();
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      await expect(group.getByRole("radio", { name: "4 stars" })).toBeChecked();
      await page.mouse.move(0, 0);
      await expect.poll(async () => (await fourth.boundingBox())?.y).toBeCloseTo(resting, 0);
    });

    test("Right and Up raise it, Left and Down lower it, Home and End go to the ends", async ({
      page,
    }) => {
      await preview(page, primitives);
      const group = page.getByRole("radiogroup", { name: "Rate this course" });
      await group.getByRole("radio", { name: "3 stars" }).focus();
      await page.keyboard.press("ArrowRight");
      await expect(group.getByRole("radio", { name: "4 stars" })).toBeChecked();
      await expect(group.getByRole("radio", { name: "4 stars" })).toBeFocused();
      await page.keyboard.press("ArrowDown");
      await expect(group.getByRole("radio", { name: "3 stars" })).toBeChecked();
      await page.keyboard.press("End");
      await expect(group.getByRole("radio", { name: "5 stars" })).toBeChecked();
      await page.keyboard.press("Home");
      await expect(group.getByRole("radio", { name: "1 star", exact: true })).toBeChecked();
      // The ring wraps the whole group.
      const ring = await group.evaluate((el) => getComputedStyle(el).boxShadow);
      expect(ring).not.toBe("none");
    });

    test("with allowHalf a click on the left half of the third star gives 2.5, half filled", async ({
      page,
    }) => {
      await preview(page, primitives);
      const group = page.getByRole("radiogroup", { name: "Half stars" });
      const third = await group.locator("[data-slot=rating-star]").nth(2).boundingBox();
      if (!third) throw new Error("no star");
      await page.mouse.click(third.x + third.width * 0.25, third.y + third.height / 2);
      await expect(group.getByRole("radio", { name: "2.5 stars" })).toBeChecked();
      await page.mouse.move(0, 0);
      await expect
        .poll(() => fills(page, "Half stars"))
        .toEqual(["full", "full", "half", "none", "none"]);
    });

    test.describe("on a touch screen", () => {
      test.use({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true });

      test("with allowHalf each star is one 44 px target, and a tap on its starting half gives the half", async ({
        page,
      }) => {
        await preview(page, primitives);
        const group = page.getByRole("radiogroup", { name: "Half stars" });
        const third = await group.locator("[data-slot=rating-star]").nth(2).boundingBox();
        if (!third) throw new Error("no star");
        expect(third.width).toBeGreaterThanOrEqual(44);
        expect(third.height).toBeGreaterThanOrEqual(44);
        await page.touchscreen.tap(third.x + third.width * 0.25, third.y + third.height / 2);
        await expect(group.getByRole("radio", { name: "2.5 stars" })).toBeChecked();
        await page.touchscreen.tap(third.x + third.width * 0.75, third.y + third.height / 2);
        await expect(group.getByRole("radio", { name: "3 stars" })).toBeChecked();
        await expect
          .poll(() => fills(page, "Half stars"))
          .toEqual(["full", "full", "full", "none", "none"]);
      });
    });

    test("clearable: a click on the checked star clears it and the group reads No rating", async ({
      page,
    }) => {
      await preview(page, primitives);
      const group = page.getByRole("radiogroup", { name: "Clearable" });
      await group.getByRole("radio", { name: "2 stars" }).click();
      for (const radio of await group.getByRole("radio").all())
        await expect(radio).not.toBeChecked();
      await expect(group).toHaveAccessibleDescription("No rating");
    });

    test("read-only 4.5 is a picture that reads Rated 4.5 out of 5 and is not focusable", async ({
      page,
    }) => {
      await preview(page, primitives);
      const picture = page.getByRole("img", { name: "Rated 4.5 out of 5" });
      await expect(picture).toBeVisible();
      expect(await picture.locator("[tabindex]").count()).toBe(0);
    });

    test("with reduced motion the preview shows and nothing lifts", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await preview(page, primitives);
      const group = page.getByRole("radiogroup", { name: "Rate this course" });
      const fourth = group.locator("[data-slot=rating-star]").nth(3);
      const box = await fourth.boundingBox();
      if (!box) throw new Error("no star");
      await page.mouse.move(box.x + box.width / 2, box.y + 1);
      await expect
        .poll(() => fills(page, "Rate this course"))
        .toEqual(["full", "full", "full", "full", "none"]);
      expect((await fourth.boundingBox())?.y).toBeCloseTo(box.y, 1);
    });
  });
}
