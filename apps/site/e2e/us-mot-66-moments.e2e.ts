import { tokens } from "@kolamui/tokens";
import { expect, type Locator, type Page, test } from "@playwright/test";

// Eleven more core components read motion moments from tokens. The Interactions page demos each
// with the real component and its own value set, so these tests drive those demos and check what
// is seen: the nav underline, the highlight glide, the radio pop, the slider over-drag and wake,
// the toast timer, the scrub step, the tooltip warm window, the branch trace, the meter wave and
// the avatar spread. With reduced motion the wake, over-drag and wave don't show.

const added = [
  "nav-indicator-size",
  "highlight-glide-duration",
  "radio-pop-scale",
  "slider-overdrag",
  "slider-wake-opacity",
  "toast-timer-size",
  "scrub-step-distance",
  "tooltip-warm-window",
  "branch-trace-duration",
  "meter-wave",
  "avatar-spread",
];

test.use({ viewport: { width: 1440, height: 1000 } });

async function interactions(page: Page) {
  await page.goto("/interactions");
  await expect(page.locator("[data-slot=library-gallery]")).toHaveAttribute("data-ready", "");
}

const demo = (page: Page, name: string): Locator =>
  page.locator(`[data-moment="${name}"] [data-slot=moment-demo]`);

/** Drags from the centre of one element by dx px, in steps, and returns a reading mid-drag. */
async function drag<T>(page: Page, from: Locator, dx: number, read: () => Promise<T>) {
  await from.scrollIntoViewIfNeeded();
  const box = await from.boundingBox();
  if (!box) throw new Error("nothing to drag");
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + dx, y, { steps: 12 });
  const reading = await read();
  await page.mouse.up();
  return reading;
}

test.describe("US-MOT-66 the eleven component moments", () => {
  test("the Interactions page and the motion docs list every moment with its default and the components that read it", async ({
    page,
  }) => {
    const all = tokens.motion.moments.tokens;
    await interactions(page);
    await expect(page.getByTestId("component-moment")).toHaveCount(all.length);
    for (const name of added) {
      const row = page.locator(`[data-moment="${name}"]`);
      await expect(row.getByRole("heading", { level: 3 })).toHaveText(`--${name}`);
      expect(await row.locator("[data-slot=read-by] a").count()).toBeGreaterThan(0);
    }
    await page.goto("/docs/motion");
    const table = page.getByRole("table", { name: "Motion moments" });
    for (const name of added)
      await expect(table.locator(`tr[data-token="${name}"]`)).toHaveCount(1);
  });

  test("--nav-indicator-size draws an underline that size under the current link", async ({
    page,
  }) => {
    await interactions(page);
    const nav = demo(page, "nav-indicator-size");
    const underline = nav.locator("[data-slot=navigation-menu-indicator]");
    await expect.poll(() => underline.evaluate((el) => el.getBoundingClientRect().height)).toBe(3);
    const link = await nav.getByRole("link", { name: "Docs" }).boundingBox();
    const line = await underline.boundingBox();
    expect(line?.width ?? 0).toBeGreaterThan(10);
    expect(line?.x ?? 0).toBeGreaterThanOrEqual((link?.x ?? 0) - 1);
    expect((line?.x ?? 0) + (line?.width ?? 0)).toBeLessThanOrEqual(
      (link?.x ?? 0) + (link?.width ?? 0) + 1,
    );
  });

  test("--highlight-glide-duration makes the Select highlight glide from item to item", async ({
    page,
  }) => {
    await interactions(page);
    await demo(page, "highlight-glide-duration").getByRole("combobox").click();
    await page.keyboard.press("ArrowDown");
    const glide = page.locator("[data-slot=highlight-glide]");
    await expect(glide).toHaveCount(1);
    // Noted as it starts: on a busy computer the glide can be over before the test looks.
    const glided = await glide.evaluateHandle((el) => {
      const properties: string[] = [];
      el.addEventListener("transitionrun", (event) =>
        properties.push((event as TransitionEvent).propertyName),
      );
      return properties;
    });
    await page.keyboard.press("ArrowDown");
    await expect.poll(() => glided.jsonValue()).toContain("translate");
  });

  test("--radio-pop-scale grows the chosen radio's dot from that scale", async ({ page }) => {
    await interactions(page);
    const yearly = demo(page, "radio-pop-scale").getByRole("radio", { name: "Yearly" });
    const from = await yearly.evaluate((radio) => {
      (radio as HTMLElement).focus();
      (radio as HTMLElement).click();
      return new Promise<number>((done) =>
        requestAnimationFrame(() => {
          const scales = radio
            .getAnimations({ subtree: true })
            .map((a) => (a.effect as KeyframeEffect).getKeyframes()[0]?.scale);
          done(Number(scales.find((scale) => scale !== undefined)));
        }),
      );
    });
    expect(from).toBeCloseTo(0.2, 2);
  });

  test("--slider-overdrag stretches the track past the end while the value stays at the end", async ({
    page,
  }) => {
    await interactions(page);
    const thumb = demo(page, "slider-overdrag").locator("[data-slot=slider-thumb]");
    const scale = await drag(page, thumb, 160, () =>
      demo(page, "slider-overdrag")
        .locator("[data-slot=slider-thumb]")
        .first()
        .evaluate((el) => {
          let node: HTMLElement | null = el as HTMLElement;
          while (node && !node.style.scale) node = node.parentElement;
          return node?.style.scale ?? "";
        }),
    );
    expect(Number.parseFloat(scale)).toBeGreaterThan(1);
    await expect(demo(page, "slider-overdrag").getByRole("slider")).toHaveAttribute(
      "aria-valuenow",
      "100",
    );
  });

  test("--slider-wake-opacity trails a wake behind the dragged thumb", async ({ page }) => {
    await interactions(page);
    const thumb = demo(page, "slider-wake-opacity").locator("[data-slot=slider-thumb]");
    const opacity = await drag(page, thumb, 60, () =>
      demo(page, "slider-wake-opacity")
        .locator("[data-slot=slider-wake]")
        .evaluate((el) => Number(getComputedStyle(el).opacity)),
    );
    expect(opacity).toBeGreaterThan(0);
  });

  test("--toast-timer-size shows a bar that shrinks over the time left and pauses on hover", async ({
    page,
  }) => {
    await interactions(page);
    await demo(page, "toast-timer-size").getByRole("button", { name: "Copy link" }).click();
    const timer = page.locator("[data-slot=toast-timer]").first();
    await expect.poll(() => timer.evaluate((el) => el.getBoundingClientRect().height)).toBe(3);
    const state = () => timer.evaluate((el) => el.getAnimations()[0]?.playState ?? "none");
    await expect.poll(state).toBe("running");
    await page.getByText("Link copied").hover();
    await expect.poll(state).toBe("paused");
  });

  test("--scrub-step-distance changes the value by one step per that many px of drag", async ({
    page,
  }) => {
    await interactions(page);
    const field = demo(page, "scrub-step-distance");
    const input = field.getByRole("textbox");
    const before = Number((await input.inputValue()).replace(/\D/g, ""));
    await drag(page, field.locator("[data-slot=number-field-scrub]"), 48, async () => null);
    const after = Number((await input.inputValue()).replace(/\D/g, ""));
    // 48 px at 12 px a step is about four steps, never the twelve the 4 px default gives.
    expect(after - before).toBeGreaterThanOrEqual(3);
    expect(after - before).toBeLessThanOrEqual(5);
  });

  test("--tooltip-warm-window opens the next tooltip at once, without its enter animation", async ({
    page,
  }) => {
    await interactions(page);
    const row = demo(page, "tooltip-warm-window");
    await row.getByRole("button", { name: "B" }).hover();
    const tooltip = page.locator("[data-slot=tooltip]");
    await expect(tooltip.filter({ hasText: "Bold" })).toBeVisible();
    await row.getByRole("button", { name: "I" }).hover();
    // Well inside the 600 ms the demo's default delay would take.
    const italic = tooltip.filter({ hasText: "Italic" });
    await expect(italic).toBeVisible({ timeout: 250 });
    await expect(italic).toHaveAttribute("data-instant", "");
  });

  test("--branch-trace-duration draws the guide line down to the children", async ({ page }) => {
    await interactions(page);
    const tree = demo(page, "branch-trace-duration");
    await tree.getByRole("treeitem", { name: "src" }).click();
    const child = tree.getByRole("treeitem", { name: "button.tsx" });
    await expect(child).toBeVisible();
    const trace = await tree
      .locator("[data-trace]")
      .first()
      .evaluate((el) => getComputedStyle(el, "::before").transitionProperty);
    expect(trace).toMatch(/scale/);
  });

  test("--meter-wave sloshes a wave on the fill's edge when the value changes", async ({
    page,
  }) => {
    await interactions(page);
    const row = demo(page, "meter-wave");
    await row.getByRole("button", { name: "Add seats" }).click();
    const running = await row
      .locator("[data-slot=meter-wave]")
      .evaluate((el) => el.getAnimations().length);
    expect(running).toBeGreaterThan(0);
  });

  test("--avatar-spread spreads the avatars apart on hover", async ({ page }) => {
    await interactions(page);
    const group = demo(page, "avatar-spread").locator("[data-slot=avatar-group]");
    const gap = () =>
      group.evaluate((el) => {
        const [a, b] = [...el.children].map((child) => child.getBoundingClientRect());
        return (b?.left ?? 0) - (a?.right ?? 0);
      });
    const resting = await gap();
    await group.hover();
    await expect.poll(gap).toBeGreaterThan(resting + 10);
  });

  test("with reduced motion the wake, the over-drag and the wave don't show", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await interactions(page);
    const thumb = demo(page, "slider-overdrag").locator("[data-slot=slider-thumb]");
    const scale = await drag(page, thumb, 160, () =>
      demo(page, "slider-overdrag").evaluate(
        (el) =>
          [...el.querySelectorAll<HTMLElement>("*")].find((n) => n.style.scale)?.style.scale ?? "",
      ),
    );
    expect(scale).toBe("");
    const wakeThumb = demo(page, "slider-wake-opacity").locator("[data-slot=slider-thumb]");
    const wakes = await drag(page, wakeThumb, 60, () =>
      demo(page, "slider-wake-opacity")
        .locator("[data-slot=slider-wake]")
        .evaluateAll((els) => els.filter((el) => Number(getComputedStyle(el).opacity) > 0).length),
    );
    expect(wakes).toBe(0);
    const row = demo(page, "meter-wave");
    await row.getByRole("button", { name: "Add seats" }).click();
    const running = await row
      .locator("[data-slot=meter-wave]")
      .evaluate((el) => el.getAnimations().length);
    expect(running).toBe(0);
  });
});
