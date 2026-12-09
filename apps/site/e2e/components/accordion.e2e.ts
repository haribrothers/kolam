import { expect, type Locator, type Page, test } from "@playwright/test";

/** Whether an element animates its changes: a transition with some property and duration. */
const animates = (locator: Locator) =>
  locator.evaluate((el) => {
    const s = getComputedStyle(el);
    return (
      s.transitionProperty !== "none" &&
      s.transitionDuration.split(",").some((d) => parseFloat(d) > 0)
    );
  });

const trigger = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const content = (page: Page, name: string) =>
  trigger(page, name).locator(
    "xpath=ancestor::*[@data-slot='accordion-item'][1]//*[@data-slot='accordion-content']",
  );
/** The element that animates: the Base UI panel, or the grid inside the Radix content. */
const motion = (page: Page, name: string) =>
  content(page, name).locator(
    "xpath=descendant-or-self::*[@data-slot='accordion-motion' or (@data-slot='accordion-content' and not(.//*[@data-slot='accordion-motion']))]",
  );

for (const primitives of ["base-ui", "radix"] as const) {
  test.describe(`US-CMP-28 Accordion (${primitives})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/preview/accordion?primitives=${primitives}`);
      await expect(page.locator("main[data-ready]")).toBeVisible();
    });

    for (const key of ["Enter", "Space"]) {
      test(`opens and closes "Is it free?" with ${key}`, async ({ page }) => {
        const free = trigger(page, "Is it free?");
        await free.focus();
        await expect(free).toHaveAttribute("aria-expanded", "true");
        await page.keyboard.press(key);
        await expect(free).toHaveAttribute("aria-expanded", "false");
        await expect(
          page.getByText("Yes. The kit is MIT licensed.", { exact: false }),
        ).toBeHidden();
        await page.keyboard.press(key);
        await expect(free).toHaveAttribute("aria-expanded", "true");
        await expect(
          page.getByText("Yes. The kit is MIT licensed.", { exact: false }),
        ).toBeVisible();
      });
    }

    test("moves focus between triggers with Up and Down", async ({ page }) => {
      await trigger(page, "Is it free?").focus();
      await page.keyboard.press("ArrowDown");
      await expect(trigger(page, "Can I use Radix?")).toBeFocused();
      await page.keyboard.press("ArrowDown");
      await expect(trigger(page, "Do I need Figma?")).toBeFocused();
      await page.keyboard.press("ArrowUp");
      await expect(trigger(page, "Can I use Radix?")).toBeFocused();
    });

    test('closes "Is it free?" when "Can I use Radix?" opens', async ({ page }) => {
      await trigger(page, "Can I use Radix?").click();
      await expect(trigger(page, "Can I use Radix?")).toHaveAttribute("aria-expanded", "true");
      await expect(trigger(page, "Is it free?")).toHaveAttribute("aria-expanded", "false");
      await expect(page.getByText("Yes. The kit is MIT licensed.", { exact: false })).toBeHidden();
    });

    test('skips the disabled "Audit log" with Down', async ({ page }) => {
      await trigger(page, "Billing").focus();
      await page.keyboard.press("ArrowDown");
      await expect(trigger(page, "Danger zone")).toBeFocused();
      await page.keyboard.press("ArrowUp");
      await expect(trigger(page, "Billing")).toBeFocused();
    });

    test("animates height and opacity at --duration-base", async ({ page }) => {
      const panel = content(page, "Can I use Radix?");
      await trigger(page, "Can I use Radix?").click();
      // Mid-animation the panel is still shorter than its content.
      const heights = await panel.evaluate(
        (el) =>
          new Promise<number[]>((resolve) => {
            const seen: number[] = [];
            const step = () => {
              seen.push(el.getBoundingClientRect().height);
              if (seen.length < 30) requestAnimationFrame(step);
              else resolve(seen);
            };
            step();
          }),
      );
      expect(new Set(heights.map(Math.round)).size).toBeGreaterThan(2);
      const transition = await motion(page, "Can I use Radix?").evaluate((el) => {
        const s = getComputedStyle(el);
        return { property: s.transitionProperty, duration: s.transitionDuration };
      });
      expect(transition.property).toMatch(/height|grid-template-rows/);
      expect(transition.property).toContain("opacity");
      expect(transition.duration).toMatch(/^0\.2s/);
    });

    test("only fades, at --duration-fast, with reduced motion", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await trigger(page, "Can I use Radix?").click();
      // The height changes at once; only the opacity fades.
      expect(
        await motion(page, "Can I use Radix?").evaluate((el) => {
          const s = getComputedStyle(el);
          return `${s.transitionProperty} ${s.transitionDuration}`;
        }),
      ).toBe("opacity 0.12s");
      expect(await animates(trigger(page, "Can I use Radix?").locator("span").last())).toBe(false);
      await expect(
        page.getByText("Every core component ships on Base UI", { exact: false }),
      ).toBeVisible();
    });

    test("triggers are 40 px tall, and the chevron turns when open", async ({ page }) => {
      const box = await trigger(page, "Is it free?").boundingBox();
      expect(box?.height).toBe(40);
      const turned = (name: string) =>
        trigger(page, name)
          .locator("span")
          .last()
          .evaluate((el) => getComputedStyle(el).rotate);
      expect(await turned("Is it free?")).toBe("180deg");
      expect(await turned("Can I use Radix?")).toBe("none");
    });
  });

  test.describe(`US-CMP-28 Accordion on touch (${primitives})`, () => {
    test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 800 } });

    test("triggers are 48 px tall on touch screens", async ({ page }) => {
      await page.goto(`/preview/accordion?primitives=${primitives}`);
      const box = await trigger(page, "Is it free?").boundingBox();
      expect(box?.height).toBe(48);
    });
  });
}
