import { expect, type Locator, type Page, test } from "@playwright/test";

const exitEase = "cubic-bezier(0.4, 0, 1, 1)";

const looks = [
  { name: "light", query: "mode=light" },
  { name: "dark", query: "mode=dark" },
  { name: "high contrast", query: "theme=high-contrast" },
];

async function open(page: Page, query = "") {
  await page.goto(`/?scene=presence&${query}`);
  await expect(page.locator("[data-ready]")).toBeAttached();
  // Let the enter presets finish.
  await page.waitForTimeout(400);
}

/** Removes a card: its toggle button. */
function toggle(page: Page, id: string) {
  return page.getByRole("button", { name: `Toggle ${id}`, exact: true }).click();
}

/** The exit an element is playing, as its computed timing and the frames it runs between. */
function exitOf(locator: Locator) {
  return locator.evaluate((element) => {
    const style = getComputedStyle(element);
    const [animation] = element.getAnimations();
    const frame = (at: number) => {
      if (!animation) return null;
      animation.pause();
      const timing = animation.effect?.getComputedTiming();
      animation.currentTime = at * Number(timing?.duration ?? 0);
      const now = getComputedStyle(element);
      return { opacity: now.opacity, scale: now.scale, translate: now.translate };
    };
    const result = {
      exit: element.getAttribute("data-motion-exit"),
      hidden: element.getAttribute("aria-hidden"),
      inert: element.hasAttribute("inert"),
      name: style.animationName,
      duration: style.animationDuration,
      delay: style.animationDelay,
      ease: style.animationTimingFunction,
      start: frame(0),
      end: frame(1),
    };
    animation?.play();
    return result;
  });
}

test.describe("US-MOT-19", () => {
  for (const look of looks) {
    test(`fade-out plays over 150 ms with ease-exit, then the element leaves the DOM (${look.name})`, async ({
      page,
    }) => {
      await open(page, look.query);
      const card = page.getByTestId("fade-out");
      await toggle(page, "fade-out");
      const exit = await exitOf(card);
      expect(exit).toMatchObject({
        exit: "fade-out",
        name: "k-fade-out",
        duration: "0.15s",
        delay: "0s",
        ease: exitEase,
        start: { opacity: "1" },
        end: { opacity: "0" },
      });
      await expect(card).toHaveCount(0);
    });
  }

  test("a leaving element is aria-hidden and inert from the moment its exit starts", async ({
    page,
  }) => {
    await open(page);
    const root = page.locator("#root");
    expect(await root.ariaSnapshot()).toContain(
      "- text: fade-out scale-out slide-out slide-out-top slow",
    );
    const card = page.getByTestId("slow");
    await toggle(page, "slow");
    // Still on the page, but gone from the accessibility tree.
    await expect(card).toBeAttached();
    expect(await root.ariaSnapshot()).toContain(
      "- text: fade-out scale-out slide-out slide-out-top\n",
    );
    const exit = await exitOf(card);
    expect(exit).toMatchObject({ exit: "fade-out", hidden: "true", inert: true });
    // A duration given for the enter (2000 ms) shortens the exit by the same 25%.
    expect(exit.duration).toBe("1.5s");
  });

  test("scale-out shrinks to 94% while it fades", async ({ page }) => {
    await open(page);
    await toggle(page, "scale-out");
    const exit = await exitOf(page.getByTestId("scale-out"));
    expect(exit).toMatchObject({
      name: "k-scale-out",
      duration: "0.15s",
      ease: exitEase,
      start: { opacity: "1", scale: "1" },
      end: { opacity: "0", scale: "0.94" },
    });
  });

  for (const dir of ["ltr", "rtl"] as const) {
    test(`slide-out leaves toward the end edge, ${dir === "ltr" ? "right" : "left"} in ${dir}`, async ({
      page,
    }) => {
      await open(page, `dir=${dir}`);
      await toggle(page, "slide-out");
      const exit = await exitOf(page.getByTestId("slide-out"));
      expect(exit).toMatchObject({ name: "k-slide-out", duration: "0.24s", ease: exitEase });
      // A whole width toward the end edge.
      const sign = dir === "ltr" ? "" : "-";
      expect(exit.end).toEqual({ opacity: "0", scale: "none", translate: `${sign}100% 0%` });
      // to="top" goes up whatever the direction.
      await toggle(page, "slide-out-top");
      const top = await exitOf(page.getByTestId("slide-out-top"));
      expect(top.end?.translate).toBe("0% -100%");
    });
  }

  test("added back mid-exit, it turns round from where it is, with no jump", async ({ page }) => {
    await open(page);
    const card = page.getByTestId("slow");
    await toggle(page, "slow");
    await expect
      .poll(() => card.evaluate((el) => Number(getComputedStyle(el).opacity)))
      .toBeLessThan(0.7);
    const run = await card.evaluate(async (element) => {
      const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
      const opacity = () => Number(getComputedStyle(element).opacity);
      const before = opacity();
      const button = [...document.querySelectorAll("button")].find(
        (b) => b.textContent === "Toggle slow",
      );
      button?.click();
      const after: number[] = [];
      for (let i = 0; i < 120 && (after.at(-1) ?? 0) < 1; i++) {
        await frame();
        after.push(opacity());
      }
      return { before, after, same: document.querySelector('[data-testid="slow"]') === element };
    });
    expect(run.same).toBe(true);
    const [first = -1, ...rest] = run.after;
    expect(Math.abs(first - run.before)).toBeLessThan(0.15);
    let previous = first;
    for (const value of rest) {
      expect(value).toBeGreaterThanOrEqual(previous - 0.01);
      previous = value;
    }
    expect(run.after.at(-1)).toBe(1);
    // Back on the page for good: no longer leaving, and the enter doesn't play again.
    await expect(card).not.toHaveAttribute("data-motion-exit");
    await expect(card).not.toHaveAttribute("aria-hidden");
    await page.waitForTimeout(300);
    expect(await card.evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
  });

  test("three rows removed at once exit together; the rows below move up on --spring-gentle, loading Motion for that", async ({
    page,
  }) => {
    const scripts: string[] = [];
    page.on("request", (request) => {
      if (request.resourceType() === "script") scripts.push(request.url());
    });
    await open(page);
    expect(scripts.filter((url) => url.includes("motion-library"))).toEqual([]);
    const below = page.getByTestId("row-5");
    const top = await below.evaluate((el) => el.getBoundingClientRect().top);
    await page.getByRole("button", { name: "Remove rows" }).click();
    const leaving = await page.evaluate(() =>
      [2, 3, 4].map((row) => {
        const element = document.querySelector(`[data-testid="row-${row}"]`) as HTMLElement;
        const [animation] = element.getAnimations();
        return {
          exit: element.getAttribute("data-motion-exit"),
          start: animation?.startTime ?? null,
          name: getComputedStyle(element).animationName,
        };
      }),
    );
    expect(leaving.map((row) => [row.exit, row.name])).toEqual([
      ["fade-out", "k-fade-out"],
      ["fade-out", "k-fade-out"],
      ["fade-out", "k-fade-out"],
    ]);
    expect(new Set(leaving.map((row) => row.start)).size).toBe(1);
    // Once they have gone, the row below rises from where it was to its new place.
    await expect(page.getByTestId("row-2")).toHaveCount(0);
    const path = await below.evaluate(async (element) => {
      const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
      const seen: number[] = [];
      for (let i = 0; i < 90; i++) {
        seen.push(element.getBoundingClientRect().top);
        await frame();
      }
      return seen;
    });
    await expect.poll(() => scripts.some((url) => url.includes("motion-library"))).toBe(true);
    const settled = path.at(-1) ?? 0;
    expect(settled).toBeLessThan(top);
    // It starts near where it was and moves up, not jumping straight to its place.
    expect(path[0]).toBeGreaterThan(settled + 20);
    expect(path.some((y) => y > settled + 1 && y < (path[0] ?? 0) - 1)).toBe(true);
  });

  test.describe("with reduced motion", () => {
    test.use({ reducedMotion: "reduce" });

    test("an exit is a fade at --duration-fast, and the rows below are in place at once", async ({
      page,
    }) => {
      const scripts: string[] = [];
      page.on("request", (request) => {
        if (request.resourceType() === "script") scripts.push(request.url());
      });
      await open(page);
      for (const id of ["scale-out", "slide-out"]) {
        await toggle(page, id);
        const exit = await exitOf(page.getByTestId(id));
        expect(exit, id).toMatchObject({
          name: "k-fade-out",
          duration: "0.12s",
          end: { opacity: "0", scale: "none", translate: "none" },
        });
      }
      await page.getByRole("button", { name: "Remove rows" }).click();
      await expect(page.getByTestId("row-2")).toHaveCount(0);
      expect(await page.getByTestId("row-5").evaluate((el) => getComputedStyle(el).transform)).toBe(
        "none",
      );
      await page.waitForTimeout(300);
      expect(scripts.filter((url) => url.includes("motion-library"))).toEqual([]);
    });
  });

  test('MotionConfig reducedMotion="always" makes an exit a fade at --duration-fast', async ({
    page,
  }) => {
    await page.goto("/?scene=presence-always");
    await expect(page.locator("[data-ready]")).toBeAttached();
    await page.waitForTimeout(300);
    await toggle(page, "scale-out");
    expect(await exitOf(page.getByTestId("scale-out"))).toMatchObject({
      name: "k-fade-out",
      duration: "0.12s",
      ease: exitEase,
    });
  });
});
