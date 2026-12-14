import { expect, type Locator, type Page, test } from "@playwright/test";
import { componentNames } from "./items";

// With prefers-reduced-motion, movement becomes a fade or nothing: no transform, translate, scale
// or rotate animation or transition may run on any component demo while it loads or while it is
// used. Motion a component marks with data-motion-essential (a spinner, an indeterminate
// progress bar) is the exception: it keeps moving, but slower than without the preference.

const names = await componentNames();

/** Extra steps for demos whose movement the generic clicks don't reach. */
const extraSteps: Record<string, (page: Page) => Promise<void>> = {
  sortable: async (page) => {
    const item = page.getByRole("list", { name: "Tasks" }).getByRole("button").first();
    await item.focus();
    await page.keyboard.press("Space");
    await page.waitForTimeout(100);
    await page.keyboard.press("ArrowDown");
    await page.waitForTimeout(100);
    await page.keyboard.press("Space");
  },
  carousel: async (page) => {
    const region = page.getByRole("region").first();
    await region.focus();
    await page.keyboard.press("ArrowRight");
  },
  resizable: async (page) => {
    await page.getByRole("separator").first().focus();
    await page.keyboard.press("ArrowRight");
  },
  tooltip: async (page) => {
    await page.locator("main button").first().hover();
    await page.waitForTimeout(900);
  },
  "hover-card": async (page) => {
    await page.locator("main a").first().hover();
    await page.waitForTimeout(1_000);
  },
  slider: async (page) => {
    await page.getByRole("slider").first().focus();
    await page.keyboard.press("PageUp");
  },
};

/**
 * Records every animation and transition the page runs, sampled each frame from the start, with
 * the properties it animates and whether it sits inside data-motion-essential.
 */
function recordAnimations() {
  type Seen = { what: string; properties: string[]; essential: boolean; duration: number };
  const seen = new Map<Animation, Seen>();
  const nameOf = (element: Element, pseudo: string | null) => {
    const slot = element.closest("[data-slot]")?.getAttribute("data-slot") ?? "";
    const own = element.getAttribute("data-slot") ?? "";
    const classes = (element.getAttribute("class") ?? "").split(/\s+/).slice(0, 6).join(".");
    return `${element.tagName.toLowerCase()}${own ? `[data-slot=${own}]` : ""}${pseudo ?? ""} in ${slot || "page"} .${classes}`;
  };
  const sample = () => {
    for (const animation of document.getAnimations()) {
      if (seen.has(animation)) continue;
      const effect = animation.effect as KeyframeEffect | null;
      const target = effect?.target;
      if (!effect || !target) continue;
      const duration = Number(effect.getComputedTiming().duration) || 0;
      let properties: string[] = [];
      if ("transitionProperty" in animation) {
        properties = [String((animation as CSSTransition).transitionProperty)];
      } else {
        properties = [
          ...new Set(
            effect
              .getKeyframes()
              .flatMap((frame) => Object.keys(frame))
              .filter((key) => !["offset", "computedOffset", "easing", "composite"].includes(key)),
          ),
        ];
      }
      seen.set(animation, {
        what: nameOf(target, effect.pseudoElement),
        properties,
        essential: Boolean(target.closest("[data-motion-essential]")),
        duration,
      });
    }
    requestAnimationFrame(sample);
  };
  requestAnimationFrame(sample);
  Object.assign(window, { __animations: () => [...seen.values()] });
}

type Seen = { what: string; properties: string[]; essential: boolean; duration: number };
const moving = /^(transform|translate|scale|rotate|offset-|all$)/;

async function movements(page: Page): Promise<string[]> {
  const all = await page.evaluate(() =>
    (window as unknown as { __animations: () => Seen[] }).__animations(),
  );
  return all
    .filter((a) => !a.essential && a.duration > 0 && a.properties.some((p) => moving.test(p)))
    .map((a) => `${a.what}: ${a.properties.join(",")} for ${Math.round(a.duration)}ms`);
}

/**
 * The controls worth pressing in a demo: things that open, expand, switch or select first, then
 * the remaining buttons, at most `limit` in all.
 */
async function controls(page: Page, limit = 10): Promise<Locator[]> {
  const main = page.locator("main");
  const selectors = [
    "[aria-haspopup]:visible, [aria-expanded]:visible",
    "[role=switch]:visible, [role=tab]:visible, [role=radio]:visible, [role=checkbox]:visible",
    "button:visible",
  ];
  const picked: Locator[] = [];
  const handles = new Set<string>();
  for (const selector of selectors) {
    const found = main.locator(selector);
    const count = await found.count();
    for (let index = 0; index < count && picked.length < limit; index++) {
      const control = found.nth(index);
      const key = await control.evaluate((el) => {
        const all = [...document.querySelectorAll("main *")];
        return String(all.indexOf(el));
      });
      if (handles.has(key)) continue;
      if (await control.isDisabled().catch(() => true)) continue;
      handles.add(key);
      picked.push(control);
    }
  }
  return picked;
}

test.use({ reducedMotion: "reduce" });

for (const name of names) {
  for (const primitives of ["base-ui", "radix"] as const) {
    test(`NFR-A11Y-04 ${name} (${primitives}) runs no movement with reduced motion`, async ({
      page,
    }) => {
      test.setTimeout(90_000);
      await page.addInitScript(recordAnimations);
      await page.goto(`/preview/${name}?primitives=${primitives}`);
      await expect(page.locator("main[data-ready]")).toBeVisible();
      await page.waitForTimeout(400);

      for (const control of await controls(page)) {
        if (!(await control.isVisible().catch(() => false))) continue;
        await control.click({ timeout: 2_000 }).catch(() => undefined);
        await page.waitForTimeout(350);
        await page.keyboard.press("Escape");
        await page.waitForTimeout(250);
      }
      await extraSteps[name]?.(page);
      await page.waitForTimeout(400);

      expect(await movements(page)).toEqual([]);
    });
  }
}

// Essential motion slows down rather than stopping.
for (const name of ["spinner", "progress", "kolam-spinner"]) {
  test(`NFR-A11Y-04 ${name}'s essential motion keeps moving, slower, with reduced motion`, async ({
    page,
  }) => {
    await page.goto(`/preview/${name}`);
    await expect(page.locator("main[data-ready]")).toBeVisible();
    const durations = () =>
      page.locator("[data-motion-essential]").evaluateAll((elements) =>
        elements.flatMap((el) =>
          el
            .getAnimations({ subtree: true })
            .filter((a) => a.playState === "running")
            .map((a) => Number(a.effect?.getComputedTiming().duration) || 0),
        ),
      );
    // A spinner that waits before it shows has nothing running until then.
    await expect.poll(async () => (await durations()).length).toBeGreaterThan(0);
    const reduced = await durations();
    await page.emulateMedia({ reducedMotion: "no-preference" });
    // A component that follows the setting in script speeds up once it has re-rendered.
    const faster = async () => {
      const full = await durations();
      return (
        full.length === reduced.length &&
        reduced.every((duration, index) => duration > (full[index] ?? Number.POSITIVE_INFINITY))
      );
    };
    await expect.poll(faster).toBe(true);
  });
}
