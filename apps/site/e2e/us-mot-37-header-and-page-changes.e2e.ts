import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { openAnimation } from "./support/animation-playground";

/** The header that gets out of the way, and the page transition on real route changes. */

const guide = (page: Page) =>
  page.getByTestId("playground-stage").getByRole("region", { name: "Guide" });
const header = (page: Page) => guide(page).locator("[data-slot=hide-on-scroll]");
const scrollBy = async (page: Page, distance: number) => {
  await guide(page).hover();
  await page.mouse.wheel(0, distance);
};
/** Px between the bottom of the header and the top of the page it belongs to; negative is hidden. */
const showing = (page: Page) =>
  header(page).evaluate(
    (bar) =>
      bar.getBoundingClientRect().bottom -
      (bar.closest("section") as Element).getBoundingClientRect().top,
  );

test.describe("US-MOT-37 Hide on scroll", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test("the header leaves past 64 px down and any scroll up brings it back", async ({ page }) => {
    await openAnimation(page, "/effects/hide-on-scroll");
    await scrollBy(page, 40);
    await expect.poll(() => guide(page).evaluate((view) => view.scrollTop)).toBe(40);
    expect(await showing(page)).toBeGreaterThan(40);
    await scrollBy(page, 200);
    await expect.poll(() => showing(page)).toBeLessThanOrEqual(0);
    await scrollBy(page, -20);
    await expect.poll(() => showing(page)).toBeGreaterThan(40);
  });

  test("the header stays while focus is inside it", async ({ page }) => {
    await openAnimation(page, "/effects/hide-on-scroll");
    await header(page).getByRole("button").focus();
    await scrollBy(page, 240);
    await expect.poll(() => guide(page).evaluate((view) => view.scrollTop)).toBe(240);
    expect(await showing(page)).toBeGreaterThan(40);
    await expect(header(page).getByRole("button")).toBeInViewport();
  });

  test.describe("with reduced motion", () => {
    test.use({ reducedMotion: "reduce" });
    test("the header never hides", async ({ page }) => {
      await openAnimation(page, "/effects/hide-on-scroll");
      await scrollBy(page, 240);
      await expect.poll(() => guide(page).evaluate((view) => view.scrollTop)).toBe(240);
      expect(await showing(page)).toBeGreaterThan(40);
    });
  });
});

/** Notes every animation of the browser's page layers, by layer, name and length. */
function recordLayers() {
  const seen: string[] = [];
  (window as unknown as { layersSeen: string[] }).layersSeen = seen;
  const frame = () => {
    for (const animation of document.getAnimations()) {
      const effect = animation.effect as KeyframeEffect | null;
      if (!effect?.pseudoElement?.startsWith("::view-transition")) continue;
      const note = `${effect.pseudoElement} ${(animation as CSSAnimation).animationName} ${effect.getComputedTiming().duration}`;
      if (!seen.includes(note)) seen.push(note);
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
const layers = (page: Page) =>
  page.evaluate(() => (window as unknown as { layersSeen: string[] }).layersSeen);

async function openHouse(page: Page, style: string) {
  await page.addInitScript(recordLayers);
  await page.goto(`/system/page-transition/${style}/rooms`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Rooms");
  // Hydrated: the transition listens for link clicks.
  await page.waitForLoadState("networkidle");
}
async function followJournal(page: Page) {
  await page.getByRole("link", { name: "Journal" }).click();
  await expect(page).toHaveURL(/\/journal$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Journal");
}
const settled = (page: Page) =>
  expect
    .poll(() =>
      page.evaluate(() => {
        const { kolamPage, kolamWipeMode } = document.documentElement.dataset;
        return kolamPage ?? kolamWipeMode ?? "settled";
      }),
    )
    .toBe("settled");

test.describe("US-MOT-37 Page transition", () => {
  const arrivals = {
    fade: "kolam-page-fade-in",
    slide: "kolam-page-slide-in",
    wipe: "kolam-page-wipe",
    iris: "kolam-page-iris",
    kolam: "kolam-wipe-show",
  };
  for (const [style, name] of Object.entries(arrivals)) {
    test(`${style} plays on a route change in 640 ms and the page is announced`, async ({
      page,
    }) => {
      await openHouse(page, style);
      await followJournal(page);
      await settled(page);
      expect(await layers(page)).toContain(`::view-transition-new(root) ${name} 640`);
      // Next.js announces the new page from inside its announcer's shadow root.
      await expect(page.locator("#__next-route-announcer__")).toHaveText(/Journal/);
    });
  }

  test("the slide comes from the other side where the page reads right to left", async ({
    page,
  }) => {
    await openHouse(page, "slide");
    await page.evaluate(() => {
      const root = document.documentElement;
      root.dir = "rtl";
      const seen: string[] = [];
      (window as unknown as { ways: string[] }).ways = seen;
      new MutationObserver(() => {
        const way = root.style.getPropertyValue("--kolam-page-way");
        if (way) seen.push(way);
      }).observe(root, { attributes: true });
    });
    await followJournal(page);
    await settled(page);
    const ways = await page.evaluate(() => (window as unknown as { ways: string[] }).ways);
    expect(new Set(ways)).toEqual(new Set(["-1"]));
  });

  test("without view transitions the pages switch with nothing in between and no error", async ({
    page,
  }) => {
    const errors: Error[] = [];
    page.on("pageerror", (error) => errors.push(error));
    await page.addInitScript(() => {
      delete (Document.prototype as Partial<Document>).startViewTransition;
    });
    await openHouse(page, "slide");
    await followJournal(page);
    expect(await layers(page)).toEqual([]);
    expect(errors).toEqual([]);
  });

  test.describe("with reduced motion", () => {
    test.use({ reducedMotion: "reduce" });
    for (const style of Object.keys(arrivals)) {
      test(`${style} is a 120 ms fade`, async ({ page }) => {
        await openHouse(page, style);
        await followJournal(page);
        await settled(page);
        const played = await layers(page);
        expect(played.some((note) => /new\(root\) .* 120$/.test(note))).toBe(true);
        expect(played.some((note) => note.includes("kolam-page-"))).toBe(false);
      });
    }
  });

  test("the docs show every style on a small site, with no axe violations", async ({ page }) => {
    await page.goto("/docs/motion");
    const demo = page.getByTestId("page-style-demo");
    await expect(demo.getByText("Rooms", { exact: true })).toHaveCount(2);
    for (const style of ["Slide", "Wipe", "Iris", "Kolam"]) {
      await demo.getByText(style, { exact: true }).click();
      await demo.locator("button[aria-pressed=false]").last().click();
      await expect(demo).not.toHaveAttribute("data-playing");
    }
    const results = await new AxeBuilder({ page })
      .include("[data-testid=page-style-demo]")
      .analyze();
    expect(results.violations).toEqual([]);
  });
});
