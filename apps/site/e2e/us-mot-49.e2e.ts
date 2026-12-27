import { expect, type Page, test } from "@playwright/test";
import { onCode, openAnimation, pickPreset } from "./support/animation-playground";
import { textContrast } from "./support/quiet";

const field = (page: Page) =>
  page.getByTestId("playground-stage").locator("[data-slot=pulli-field]");
const background = "/backgrounds/pulli-field?columns=31&rows=21&dotSize=8";

/**
 * Each dot's strength with how far its edge lies past the marked text's box, in px: zero or less
 * is under the text. The box is the lines of text alone, as the quiet zone measures it.
 */
const dots = (page: Page) =>
  field(page).evaluate((root) => {
    const range = document.createRange();
    const lines = [...root.querySelectorAll("[data-quiet] > *")].map((line) => {
      range.selectNodeContents(line);
      return range.getBoundingClientRect();
    });
    const left = Math.min(...lines.map((line) => line.left));
    const right = Math.max(...lines.map((line) => line.right));
    const top = Math.min(...lines.map((line) => line.top));
    const bottom = Math.max(...lines.map((line) => line.bottom));
    return [...root.querySelectorAll<HTMLElement>("[aria-hidden] > span")].map((dot) => {
      const box = dot.getBoundingClientRect();
      const x = (box.left + box.right) / 2;
      const y = (box.top + box.bottom) / 2;
      const across = Math.max(left - x, x - right, 0);
      const down = Math.max(top - y, y - bottom, 0);
      return {
        x,
        y,
        past: Math.hypot(across, down),
        strength: Number(getComputedStyle(dot).opacity),
      };
    });
  });

/** The strongest dot under the text or within the 16 px around it. */
const behind = async (page: Page) =>
  Math.max(...(await dots(page)).filter((dot) => dot.past <= 4).map((dot) => dot.strength));

test.describe("US-MOT-49 Keep text readable over a background with a quiet zone", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  for (const scheme of ["light", "dark"] as const) {
    test(`softens the dots behind the text only, and runs at full strength past the feather (${scheme})`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await openAnimation(page, `${background}&quietShape=box`);
      const all = await dots(page);
      const under = all.filter((dot) => dot.past <= 4);
      const outside = all.filter((dot) => dot.past > 16 + 80 + 12);
      expect(under.length).toBeGreaterThan(10);
      expect(outside.length).toBeGreaterThan(10);
      for (const dot of under) expect(dot.strength).toBeLessThan(0.6);
      for (const dot of outside) expect(dot.strength).toBe(1);
      // Between the two it eases from one to the other.
      const feather = all.filter((dot) => dot.past > 40 && dot.past < 70);
      expect(feather.some((dot) => dot.strength > 0.6 && dot.strength < 1)).toBe(true);
    });
  }

  test('"clear" softens further than "soft", and "off" warns and leaves the text unprotected', async ({
    page,
  }) => {
    await openAnimation(page, background);
    const soft = await behind(page);
    await openAnimation(page, `${background}&quietZone=clear`);
    expect(await behind(page)).toBeLessThan(soft * 0.5);

    const zone = page.getByRole("combobox", { name: "Quiet zone" });
    await zone.click();
    await page.getByRole("option", { name: "Off, unprotected" }).click();
    await expect(zone).toHaveText("Off, unprotected");
    await expect(page.getByTestId("hint-unprotected")).toContainText(
      "Text over this background may be hard to read.",
    );
    await expect.poll(() => behind(page)).toBe(1);
    await onCode(page, (code) => expect(code).toContainText('quietZone="off"'));
    await pickPreset(page, "Courtyard");
    await expect(page.getByTestId("hint-unprotected")).toHaveCount(0);
  });

  test("follows the text within a frame when it moves, whatever moved it", async ({ page }) => {
    await openAnimation(page, background);
    const moves: Record<string, string> = {
      "its own style": "translate: 0 120px",
      "something beside it": "",
    };
    for (const [what, style] of Object.entries(moves)) {
      await openAnimation(page, background);
      const frames = await field(page).evaluate(async (root, css) => {
        const marked = root.querySelector<HTMLElement>("[data-quiet]");
        const all = [...root.querySelectorAll<HTMLElement>("[aria-hidden] > span")];
        if (!marked) return -1;
        const before = all.map((dot) => dot.style.getPropertyValue("--k-quiet")).join();
        const changed = () =>
          all.map((dot) => dot.style.getPropertyValue("--k-quiet")).join() !== before;
        if (css) marked.style.cssText = css;
        else {
          const beside = document.createElement("div");
          beside.style.cssText = "width: 160px; height: 10px";
          marked.before(beside);
        }
        for (let frame = 0; frame < 10; frame++) {
          // Read after the browser has drawn this frame.
          await new Promise((done) => requestAnimationFrame(() => setTimeout(done)));
          if (changed()) return frame;
        }
        return 10;
      }, style);
      expect(frames, what).toBeGreaterThanOrEqual(0);
      expect(frames, what).toBeLessThanOrEqual(1);
      expect(await behind(page), what).toBeLessThan(0.6);
    }
  });

  test("keeps the same zone in the still frame, from the switch and from the system setting", async ({
    page,
  }) => {
    await openAnimation(page, background);
    const moving = (await dots(page)).map((dot) => dot.strength);
    await openAnimation(page, `${background}&stage-motion=reduced`);
    await expect(field(page)).toHaveAttribute("data-still", "");
    // The reduced-motion line takes a little of the stage's height, so compare under the text.
    expect(await behind(page)).toBeCloseTo(Math.min(...moving), 2);

    await page.emulateMedia({ reducedMotion: "reduce" });
    await openAnimation(page, background);
    await expect(field(page)).toHaveAttribute("data-still", "");
    expect((await dots(page)).map((dot) => dot.strength)).toEqual(moving);
  });

  test("keeps the same zone on a shader's CSS fallback, and logs no error", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    page.on("pageerror", (error) => errors.push(error.message));
    await page.addInitScript(() => {
      const open = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...args) {
        return args[0] === "webgl2" ? null : Reflect.apply(open, this, args);
      } as typeof open;
    });
    for (const scheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme: scheme });
      await openAnimation(page, "/backgrounds/dawn-rays");
      const rays = page.getByTestId("playground-stage").locator("[data-slot=dawn-rays]");
      await expect(rays.locator("[data-fallback]")).toBeVisible();
      await expect
        .poll(() =>
          rays
            .locator(":scope > [aria-hidden]")
            .evaluate((layer) => getComputedStyle(layer).maskImage),
        )
        .toContain("gradient");
      expect(await textContrast(rays), scheme).toBeGreaterThanOrEqual(4.5);
    }
    expect(errors).toEqual([]);
  });
});
