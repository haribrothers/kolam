import { expect, type Frame, type Locator, type Page, test } from "@playwright/test";
import { expectCode, openAnimation, pickPreset, showRail } from "./support/animation-playground";
import { flashes, libraryViewport, openTogether, setHidden } from "./support/library-rules";
import { lookAfter, passes, unhurried } from "./support/page-clock";
import { textContrast } from "./support/quiet";

const playground = "/backgrounds/fluid/playground";
const looks = ["ether", "molten", "chrome", "ferro", "heat", "rangoli"] as const;
const presets = [
  "lotus-pond",
  "lamp-oil",
  "silver-vessel",
  "lodestone",
  "summer-road",
  "temple-tank",
  "holi",
] as const;
const every = (key: string, values: readonly string[]) =>
  values.map((value) => ({ name: value, url: `${playground}?${key}=${value}` }));

const fluidIn = (root: Page | Frame) =>
  root.getByTestId("playground-stage").locator("[data-slot=fluid]");

/** Waits until a fluid draws, or shows its still version. */
const drawing = (fluid: Locator) =>
  expect(fluid.locator("canvas:not([style*='display: none']), [data-fallback]")).toBeVisible({
    timeout: 60_000,
  });

/** The picture of a fluid in 24 × 12 patches, as red, green and blue from 0 to 255. */
async function patches(fluid: Locator): Promise<number[][]> {
  const shot = await fluid.screenshot({
    animations: "allow",
    scale: "css",
    // The stage counts its frames in a corner of its own.
    style: "[data-testid=frame-rate]{visibility:hidden!important}",
  });
  return fluid.evaluate(async (_, base64) => {
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    const image = await createImageBitmap(new Blob([bytes], { type: "image/png" }));
    const pen = new OffscreenCanvas(24, 12).getContext("2d");
    if (!pen) return [];
    pen.imageSmoothingQuality = "high";
    pen.drawImage(image, 0, 0, 24, 12);
    const { data } = pen.getImageData(0, 0, 24, 12);
    return Array.from({ length: 24 * 12 }, (__, i) => [...data.slice(i * 4, i * 4 + 3)]);
  }, shot.toString("base64"));
}
/** How far apart two pictures are: the mean difference of their channels. */
const apart = (one: number[][], other: number[][]) =>
  one.reduce(
    (sum, rgb, i) =>
      sum + rgb.reduce((all, value, c) => all + Math.abs(value - (other[i]?.[c] ?? 0)), 0) / 3,
    0,
  ) / Math.max(1, one.length);

test.beforeEach(({ page }) => unhurried(page));

test.describe("US-MOT-57 the six looks of the fluid", () => {
  test.use({ viewport: libraryViewport });

  for (const scheme of ["light", "dark"] as const) {
    test(`are told apart at a glance, fill the box and never flash (${scheme})`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: scheme });
      const opened = await openTogether(page, every("look", looks));
      for (const { frame } of opened.frames) await drawing(fluidIn(frame));
      expect(await flashes(page, opened, 4_000)).toEqual([]);
      await setHidden(opened, true);
      const pictures: number[][][] = [];
      for (const { name, frame } of opened.frames) {
        const picture = await patches(fluidIn(frame));
        // Each quarter of the box has light and shade of its own: none is left empty.
        for (const [left, top] of [
          [0, 0],
          [12, 0],
          [0, 6],
          [12, 6],
        ] as const) {
          const values = picture
            .filter((_, i) => {
              const [x, y] = [i % 24, Math.floor(i / 24)];
              return x >= left && x < left + 12 && y >= top && y < top + 6;
            })
            .map(([r = 0, g = 0, b = 0]) => 0.3 * r + 0.6 * g + 0.1 * b);
          const range = Math.max(...values) - Math.min(...values);
          expect.soft(range, `${name}, the quarter at ${left}, ${top}`).toBeGreaterThan(8);
        }
        pictures.push(picture);
      }
      for (const [i, one] of pictures.entries())
        for (const [j, other] of pictures.slice(i + 1).entries())
          expect.soft(apart(one, other), `${looks[i]} and ${looks[i + 1 + j]}`).toBeGreaterThan(12);
      expect(opened.errors).toEqual([]);
    });

    test(`leave the text readable in every preset (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      for (const group of [presets.slice(0, 4), presets.slice(4)]) {
        const opened = await openTogether(page, every("preset", group));
        for (const { frame } of opened.frames) await drawing(fluidIn(frame));
        for (const moment of [1, 2]) {
          await passes(page, 700);
          await setHidden(opened, true);
          for (const { name, frame } of opened.frames)
            expect
              .soft(await textContrast(fluidIn(frame)), `${name}, moment ${moment}`)
              .toBeGreaterThanOrEqual(4.5);
          await setHidden(opened, false);
        }
        await page.unroute("**/library-rules");
      }
    });
  }

  test("show a still version in their colours without WebGL2, and no error", async ({ page }) => {
    const opened = await openTogether(page, every("look", looks), { withoutWebGL: true });
    for (const { name, frame } of opened.frames) {
      const fluid = fluidIn(frame);
      await expect(fluid.locator("[data-fallback]"), name).toBeVisible();
      await expect(fluid.locator("canvas"), name).toHaveCount(0);
    }
    expect(opened.errors).toEqual([]);
  });

  test("show the still version when the context is lost", async ({ page }) => {
    const opened = await openTogether(page, every("look", looks));
    for (const { name, frame } of opened.frames) {
      const fluid = fluidIn(frame);
      await drawing(fluid);
      await frame.evaluate(() => {
        for (const context of window.libraryWatch.contexts)
          context.getExtension("WEBGL_lose_context")?.loseContext();
      });
      await expect(fluid.locator("[data-fallback]"), name).toBeVisible();
    }
    expect(opened.errors.filter((error) => !error.includes("CONTEXT_LOST"))).toEqual([]);
  });

  test("hold one still frame with reduced motion, each its own", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const opened = await openTogether(page, every("look", looks));
    for (const { name, frame } of opened.frames) {
      const fluid = fluidIn(frame);
      await drawing(fluid);
      await expect(fluid, name).toHaveAttribute("data-still", "");
      const before = await patches(fluid);
      await fluid.hover({ position: { x: 60, y: 60 } });
      await fluid.click({ position: { x: 90, y: 60 } });
      expect.soft(apart(before, await patches(fluid)), name).toBe(0);
    }
  });
});

/**
 * How much of a fluid is darker than `level`, 0 to 1, and the most its red, green and blue part.
 */
const darkness = async (fluid: Locator, level: number) => {
  const shot = await fluid.screenshot({ animations: "allow", scale: "css" });
  return fluid.evaluate(
    async (_, [base64, most]) => {
      const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
      const image = await createImageBitmap(new Blob([bytes], { type: "image/png" }));
      const pen = new OffscreenCanvas(image.width, image.height).getContext("2d");
      if (!pen) return { dark: 0, tint: 255 };
      pen.drawImage(image, 0, 0);
      // The corner where the stage counts its frames is left out.
      const { data } = pen.getImageData(0, 60, image.width, image.height - 120);
      let [dark, tint] = [0, 0];
      for (let i = 0; i < data.length; i += 4) {
        const [r = 0, g = 0, b = 0] = data.slice(i, i + 3);
        if (0.3 * r + 0.6 * g + 0.1 * b < most) dark++;
        tint += Math.max(r, g, b) - Math.min(r, g, b);
      }
      return { dark: (dark * 4) / data.length, tint: (tint * 4) / data.length };
    },
    [shot.toString("base64"), level] as const,
  );
};

test.describe("US-MOT-57 what each look is made of", () => {
  test.use({ colorScheme: "dark" });

  test("molten is a few threads in the dark", async ({ page }) => {
    await openAnimation(page, `${playground}?look=molten`);
    await drawing(fluidIn(page));
    await passes(page, 1_500);
    expect((await darkness(fluidIn(page), 60)).dark).toBeGreaterThan(0.85);
  });

  test("chrome is neutral silver between large dark pools", async ({ page }) => {
    await openAnimation(page, `${playground}?look=chrome`);
    await drawing(fluidIn(page));
    await passes(page, 1_500);
    const { dark, tint } = await darkness(fluidIn(page), 45);
    expect.soft(dark).toBeGreaterThan(0.35);
    expect.soft(dark).toBeLessThan(0.7);
    expect.soft(tint, "how far from grey, 0 to 255").toBeLessThan(4);
  });

  test("heat leaves dark ground between its crescents, near the source most of all", async ({
    page,
  }) => {
    // The text is left unprotected, so its quiet zone does not count as dark.
    await openAnimation(page, `${playground}?look=heat&grain=0&quietZone=off`);
    const fluid = fluidIn(page);
    await drawing(fluid);
    await passes(page, 1_500);
    expect((await darkness(fluid, 45)).dark).toBeGreaterThan(0.3);
  });

  test("colour the pointer adds shows as a ribbon of its own", async ({ page }) => {
    const swept = async (add: boolean) => {
      await openAnimation(page, `${playground}?autoStir=false&drift=none&addPowder=${add}`);
      const fluid = fluidIn(page);
      await drawing(fluid);
      await passes(page, 1_500);
      const box = await fluid.boundingBox();
      if (!box) throw new Error("The fluid has no box.");
      for (let i = 0; i <= 24; i++) {
        await page.mouse.move(box.x + box.width * (0.1 + 0.033 * i), box.y + box.height * 0.2);
        await passes(page, 16);
      }
      return patches(fluid);
    };
    expect(apart(await swept(false), await swept(true))).toBeGreaterThan(4);
  });
});

test.describe("US-MOT-57 the fluid answers", () => {
  // A still liquid, so what changes in it is the answer. The drawn looks answer at any speed; the
  // simulated ones need theirs to carry it.
  const calm = "autoStir=false&drift=none";
  const speeds: Partial<Record<(typeof looks)[number], number>> = { ether: 0.2, rangoli: 1 };

  for (const look of looks) {
    test(`${look}: the pointer, a click and the Stir button`, async ({ page }) => {
      await openAnimation(page, `${playground}?look=${look}&${calm}&speed=${speeds[look] ?? 0}`);
      const fluid = fluidIn(page);
      await drawing(fluid);
      const box = await fluid.boundingBox();
      if (!box) throw new Error("no box");
      // How far it runs by itself in as long as each answer takes, once it has started or settled.
      let rest = await patches(fluid);
      let own = Number.POSITIVE_INFINITY;
      await expect(async () => {
        await passes(page, 700);
        const next = await patches(fluid);
        own = apart(rest, next);
        rest = next;
        // A drawn look held at no speed stands quite still once it has come in. Powder drifts on.
        expect(own).toBeLessThan(look === "rangoli" ? 2.5 : look === "ether" ? 0.3 : 0.1);
      }).toPass({ timeout: 90_000, intervals: [0] });
      const to = (x: number, y: number) => () =>
        page.mouse.move(box.x + box.width * x, box.y + box.height * y);
      const moves = [
        ...Array.from({ length: 13 }, (_, i) => to(0.08 + 0.012 * i, 0.75)),
        ...Array.from({ length: 6 }, (_, i) => to(0.207 - 0.0173 * i, 0.725 - 0.025 * i)),
      ];
      // A frame for each move, and looked at as the last is made: a thin liquid soon calms again.
      let touched = await lookAfter(page, moves, 32, () => patches(fluid));
      const swept = apart(rest, touched);
      const answer = async (from: typeof rest) => {
        touched = await patches(fluid);
        return apart(from, touched);
      };
      if (swept <= own + 0.15)
        await expect
          .poll(() => answer(rest), { message: "the pointer" })
          .toBeGreaterThan(own + 0.15);
      const before = touched;
      await fluid.getByRole("button", { name: "Stir" }).click();
      await expect.poll(() => answer(before), { message: "Stir" }).toBeGreaterThan(own + 0.15);
    });
  }

  test("over the page it stays in its stage, lets clicks through and keeps its button", async ({
    page,
  }) => {
    await openAnimation(page, `${playground}?area=page`);
    const fluid = fluidIn(page);
    await drawing(fluid);
    await expect(fluid).toHaveCSS("position", "fixed");
    await expect(fluid).toHaveCSS("pointer-events", "none");
    const [stage, box] = [
      await page.getByTestId("playground-stage").boundingBox(),
      await fluid.boundingBox(),
    ];
    expect(box?.width ?? 0).toBeLessThanOrEqual((stage?.width ?? 0) + 1);
    expect(box?.height ?? 0).toBeGreaterThan(200);
    await fluid.getByRole("button", { name: "Stir" }).click();
  });
});

test.describe("US-MOT-57 the fluid's playground", () => {
  const groups = ["Look", "Colour", "Flow", "Light", "Pointer", "Text", "Entrance"];

  test("shows only the controls the look uses, under the same headings", async ({ page }) => {
    await openAnimation(page, playground);
    const rail = await showRail(page, "Props");
    const look = rail.getByRole("combobox", { name: "Look", exact: true });
    const has = (prop: string, count: 0 | 1) =>
      expect(rail.locator(`[data-control="${prop}"]`), prop).toHaveCount(count);
    await expect(rail.getByRole("heading", { level: 3 })).toHaveText(groups);
    await has("persistence", 1);
    await has("spikeHeight", 0);
    // Only the code of the look shown is fetched: the next one's comes when it is picked.
    const fetched: string[] = [];
    page.on("request", (request) => {
      if (request.resourceType() === "script") fetched.push(request.url());
    });
    await look.click();
    await page.getByRole("option", { name: "Ferrofluid" }).click();
    await expect(fluidIn(page)).toHaveAttribute("data-fluid", "ferro");
    await drawing(fluidIn(page));
    expect(fetched.length).toBeGreaterThan(0);
    await expect(rail.getByRole("combobox", { name: "Preset" })).toHaveText("Lodestone");
    // A heading with nothing under it goes too: the spikes' light is all in its colours.
    await expect(rail.getByRole("heading", { level: 3 })).toHaveText(
      groups.filter((group) => group !== "Light"),
    );
    await has("persistence", 0);
    await has("start", 0);
    await has("spikeHeight", 1);
    await expect(page).toHaveURL(/\?preset=lodestone$/);
    await expectCode(page, '<Fluid ref={fluid} preset="lodestone">');
  });

  test("a preset changes the look, the colours and the flow at once", async ({ page }) => {
    await openAnimation(page, playground);
    const seen: number[][][] = [];
    for (const [name, look] of [
      ["Lotus pond", "ether"],
      ["Lamp oil", "molten"],
      ["Silver vessel", "chrome"],
      ["Lodestone", "ferro"],
      ["Summer road", "heat"],
      ["Temple tank", "rangoli"],
      ["Holi", "ether"],
    ] as const) {
      await pickPreset(page, name);
      await expect(fluidIn(page)).toHaveAttribute("data-fluid", look);
      await drawing(fluidIn(page));
      let picture: number[][] = [];
      // A busy computer may still be getting the new look ready.
      await expect(async () => {
        await passes(page, 1_200);
        picture = await patches(fluidIn(page));
        for (const other of seen) expect(apart(picture, other), name).toBeGreaterThan(10);
      }).toPass({ timeout: 30_000, intervals: [0] });
      seen.push(picture);
    }
  });

  test("only the rangoli look starts with one, and the glowing liquid can be asked to", async ({
    page,
  }) => {
    for (const [query, value] of [
      ["", "Already flowing"],
      ["?look=rangoli", "Rangoli"],
      ["?start=rangoli", "Rangoli"],
    ] as const) {
      await openAnimation(page, `${playground}${query}`);
      const rail = await showRail(page, "Props");
      await expect(rail.getByRole("combobox", { name: "Start" })).toHaveText(value);
    }
  });
});

// The speed rule for every item measures the default look only, so each look is measured here too:
// 50 fps for five seconds and no long task, on a processor slowed four times.
test.describe("US-MOT-57 every look keeps its speed", () => {
  test.describe.configure({ mode: "default", retries: 1 });
  test.use({ viewport: { width: 1280, height: 800 } });

  for (const look of looks) {
    test(`${look} keeps 50 fps for 5 s with no long task @perf`, async ({ page }) => {
      await openAnimation(page, `${playground}?look=${look}`);
      const fluid = fluidIn(page);
      await drawing(fluid);
      const session = await page.context().newCDPSession(page);
      await session.send("Emulation.setCPUThrottlingRate", { rate: 4 });
      const { fps, longest } = await fluid.evaluate(async () => {
        let longest = 0;
        const observer = new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) longest = Math.max(longest, entry.duration);
        });
        observer.observe({ type: "longtask" });
        const frame = () => new Promise<number>((done) => requestAnimationFrame(done));
        const start = await frame();
        let now = start;
        let frames = 0;
        while (now - start < 5_000) {
          now = await frame();
          frames++;
        }
        observer.disconnect();
        return { fps: (frames * 1000) / (now - start), longest };
      });
      const size = await fluid.locator("canvas").evaluate((canvas: HTMLCanvasElement) => {
        return `${canvas.width} by ${canvas.height}`;
      });
      test.info().annotations.push({ type: "measured", description: `${fps} fps, ${size}` });
      expect.soft(fps, `frames a second at ${size}`).toBeGreaterThanOrEqual(50);
      expect.soft(longest, "the longest task, in ms").toBeLessThanOrEqual(50);
    });
  }
});
