import { expect, type Page, test } from "@playwright/test";

const box = async (page: Page, testId: string) => {
  const rect = await page.getByTestId(testId).boundingBox();
  if (!rect) throw new Error(`${testId} is not visible`);
  return rect;
};
const transform = (page: Page, testId: string) =>
  page
    .getByTestId(testId)
    .locator("svg")
    .evaluate((el) => getComputedStyle(el).scale);

for (const primitives of ["base-ui", "radix"] as const) {
  test.describe(`US-CMP-30 Direction (${primitives})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/preview/direction?primitives=${primitives}`);
      await expect(page.locator("main[data-ready]")).toBeVisible();
    });

    test("mirrors spacing and alignment through logical properties", async ({ page }) => {
      const ltr = await box(page, "ltr-member");
      const ltrAvatar = await box(page, "ltr-member-avatar");
      const rtl = await box(page, "rtl-member");
      const rtlAvatar = await box(page, "rtl-member-avatar");
      // ps-3 puts the avatar 12 px (plus the 1 px border) from the start edge, whichever side that is.
      expect(ltrAvatar.x - ltr.x).toBeCloseTo(13, 0);
      expect(rtl.x + rtl.width - (rtlAvatar.x + rtlAvatar.width)).toBeCloseTo(13, 0);
      const padding = (testId: string) =>
        page
          .getByTestId(testId)
          .evaluate((el) => [getComputedStyle(el).paddingLeft, getComputedStyle(el).paddingRight]);
      expect(await padding("ltr-member")).toEqual(["12px", "16px"]);
      expect(await padding("rtl-member")).toEqual(["16px", "12px"]);
      // The chevron sits at the end: right in LTR, left in RTL.
      expect((await box(page, "ltr-member-chevron")).x).toBeGreaterThan(ltrAvatar.x);
      expect((await box(page, "rtl-member-chevron")).x).toBeLessThan(rtlAvatar.x);
    });

    test("flips direction icons and leaves the others as drawn", async ({ page }) => {
      expect(await transform(page, "ltr-member-chevron")).toBe("none");
      expect(await transform(page, "rtl-member-chevron")).toBe("-1 1");
      expect(await transform(page, "ltr-member-star")).toBe("none");
      expect(await transform(page, "rtl-member-star")).toBe("none");
    });

    test("slider arrows follow the reading direction", async ({ page }) => {
      const ltr = page.getByRole("slider", { name: /^Volume/ });
      await ltr.focus();
      await page.keyboard.press("ArrowRight");
      await expect(ltr).toHaveAttribute("aria-valuenow", "41");

      const rtl = page.getByRole("slider", { name: /^الصوت/ });
      await rtl.focus();
      await page.keyboard.press("ArrowLeft");
      await expect(rtl).toHaveAttribute("aria-valuenow", "41");
      await page.keyboard.press("ArrowRight");
      await page.keyboard.press("ArrowRight");
      await expect(rtl).toHaveAttribute("aria-valuenow", "39");
    });

    test("tab arrows follow the reading direction", async ({ page }) => {
      const ltr = page.getByRole("tablist", { name: "Project sections" });
      await ltr.getByRole("tab", { name: "Overview" }).focus();
      await page.keyboard.press("ArrowRight");
      await expect(ltr.getByRole("tab", { name: "Activity" })).toBeFocused();
      await expect(ltr.getByRole("tab", { name: "Activity" })).toHaveAttribute(
        "aria-selected",
        "true",
      );

      const rtl = page.getByRole("tablist", { name: "أقسام المشروع" });
      await rtl.getByRole("tab", { name: "نظرة عامة" }).focus();
      await page.keyboard.press("ArrowLeft");
      await expect(rtl.getByRole("tab", { name: "النشاط" })).toBeFocused();
      await expect(rtl.getByRole("tab", { name: "النشاط" })).toHaveAttribute(
        "aria-selected",
        "true",
      );
      await page.keyboard.press("ArrowRight");
      await expect(rtl.getByRole("tab", { name: "نظرة عامة" })).toBeFocused();
      // The next tab sits to the left of the first one in right to left.
      const first = await rtl.getByRole("tab", { name: "نظرة عامة" }).boundingBox();
      const second = await rtl.getByRole("tab", { name: "النشاط" }).boundingBox();
      expect(second?.x ?? 0).toBeLessThan(first?.x ?? 0);
    });

    for (const [dir, options, moveTo, inbox, open, close] of [
      ["ltr", "Options", "Move to", "Inbox", "ArrowRight", "ArrowLeft"],
      ["rtl", "خيارات", "نقل إلى", "البريد الوارد", "ArrowLeft", "ArrowRight"],
    ] as const) {
      test(`a submenu opens with ${open}, towards the end of the line (${dir})`, async ({
        page,
      }) => {
        await page.getByRole("button", { name: options }).click();
        const trigger = page.getByRole("menuitem", { name: moveTo });
        await trigger.focus();
        await page.keyboard.press(close);
        await expect(page.getByRole("menuitem", { name: inbox })).toHaveCount(0);
        await page.keyboard.press(open);
        const item = page.getByRole("menuitem", { name: inbox });
        await expect(item).toBeFocused();
        const parent = await trigger.boundingBox();
        await expect
          .poll(async () => {
            const sub = await page.locator("[data-slot=dropdown-menu-sub-popup]").boundingBox();
            if (!parent || !sub) return false;
            return dir === "rtl"
              ? sub.x + sub.width <= parent.x + 1
              : sub.x >= parent.x + parent.width - 1;
          })
          .toBe(true);
        // The chevron that opens the submenu points towards it: the direction icon turns round
        // itself in right-to-left text.
        const chevron = trigger.locator("svg");
        expect(await chevron.evaluate((el) => getComputedStyle(el).transform)).toBe(
          dir === "rtl" ? "matrix(-1, 0, 0, 1, 0, 0)" : "none",
        );
        await page.keyboard.press(close);
        await expect(trigger).toBeFocused();
        await expect(page.getByRole("menuitem", { name: inbox })).toHaveCount(0);
      });
    }

    test("the slider fills from the right in right to left", async ({ page }) => {
      const rtl = page.getByRole("slider", { name: /^الصوت/ });
      const thumb = await rtl.boundingBox();
      const section = await page
        .getByRole("region", { name: "من اليمين إلى اليسار" })
        .boundingBox();
      if (!thumb || !section) throw new Error("not visible");
      // 40 % from the right edge is past the middle on the right half.
      expect(thumb.x + thumb.width / 2).toBeGreaterThan(section.x + section.width / 2);
    });
  });
}
