import {
  activity,
  drawn,
  flashes,
  groupsOf,
  type LibraryItem,
  libraryItems,
  libraryViewport,
  openTogether,
  perPage,
  setHidden,
} from "./support/library-rules";
import { textContrast } from "./support/quiet";
import { expect, type Page, test } from "./support/test";

// The motion library's rules, run over every item in the registry: a new item is covered without a
// test of its own. Items share a page, six at a time, and the rules that watch over time watch all
// six at once. An item's own behaviour is tested in the file of its own story.

const items = await libraryItems();
const named = (list: readonly LibraryItem[]) => list.map((item) => item.name).join(", ");
const previews = (list: readonly LibraryItem[], query = "") =>
  list.map(({ name, preview }) => ({ name, url: `${preview}${query}` }));
/** What makes an item draw with WebGL, for the items that don't as they come. */
const webglSettings: Record<string, string> = {
  "logo-light": "style=liquid",
  marquee: "preset=river-bend",
  "pulli-trail": "style=smoke",
};
/** What shows without WebGL. A marquee has no still picture: its real images show, with faded ends. */
const fallbackOf = (name: string) =>
  name === "marquee" ? "[data-slot=marquee]:not([data-drawn])" : "[data-fallback]";
const webglPreviews = (list: readonly LibraryItem[]) =>
  list.map(({ name, preview, playground }) => ({
    name,
    url: webglSettings[name] ? `${playground}?${webglSettings[name]}` : preview,
  }));
const tagged = (...tags: string[]) =>
  items.filter((item) => item.tags.some((tag) => tags.includes(tag)));

/**
 * How many pixels differ by more than a trace between two pictures. A hidden spinner that keeps
 * turning makes the browser redraw the edges around it, which can round a pixel one shade apart:
 * that is not movement anyone sees, while anything that moves changes far more than that.
 */
const changedPixels = (page: Page, one: Buffer | undefined, two: Buffer | undefined) =>
  page.evaluate(
    async ([a, b]) => {
      const read = async (data: string) => {
        const image = await createImageBitmap(await (await fetch(data)).blob());
        const canvas = new OffscreenCanvas(image.width, image.height);
        const context = canvas.getContext("2d") as OffscreenCanvasRenderingContext2D;
        context.drawImage(image, 0, 0);
        return context.getImageData(0, 0, image.width, image.height);
      };
      const [x, y] = await Promise.all([read(a ?? ""), read(b ?? "")]);
      if (x.width !== y.width || x.height !== y.height) return x.width * x.height;
      let changed = 0;
      for (let i = 0; i < x.data.length; i += 4)
        for (let c = 0; c < 4; c++)
          if (Math.abs((x.data[i + c] ?? 0) - (y.data[i + c] ?? 0)) > 2) {
            changed++;
            break;
          }
      return changed;
    },
    [one, two].map(
      (shot) => `data:image/png;base64,${(shot ?? Buffer.alloc(0)).toString("base64")}`,
    ),
  );

/** A component effect's playground has a frame counter of its own, which asks for one per frame. */
const framesOfPage = (item: LibraryItem | undefined, beats: number) =>
  item?.effect ? beats + 1 : 0;

test.use({ viewport: libraryViewport });

test.describe("US-MOT-43 items run only while they are seen, and never flash", () => {
  test("the checks notice an element and a patch that flash, and one that never rests", async ({
    page,
  }) => {
    const bad = (css: string) =>
      `<!doctype html><link rel="icon" href="data:,"><style>@keyframes flash{50%{${css}}}body{margin:0}div{height:400px;background:black;animation:flash 400ms steps(1) infinite}</style><main data-ready="">item<div></div></main>`;
    for (const [name, css] of Object.entries({ fades: "opacity:0", paints: "background:white" }))
      await page.route(`**/library-rules/${name}`, (route) =>
        route.fulfill({ contentType: "text/html", body: bad(css) }),
      );
    const opened = await openTogether(page, [
      { name: "fades", url: "/library-rules/fades" },
      { name: "paints", url: "/library-rules/paints" },
    ]);
    const found = (await flashes(page, opened, 2_000)).join("\n");
    expect(found).toContain("fades: an element changes brightness");
    expect(found).toContain("paints: part of the picture changes brightness");
    await setHidden(opened, true);
    for (const { frame } of opened.frames)
      expect((await activity(frame, 100)).running).toEqual(["div in page"]);
  });

  for (const group of groupsOf(items, perPage)) {
    test(`${named(group)}`, async ({ page }) => {
      const opened = await openTogether(page, previews(group));
      expect(await flashes(page, opened, 5_000)).toEqual([]);

      const asleep = async (when: string) => {
        // An item has a moment to notice, then everything must be at rest.
        await page.waitForTimeout(300);
        const found = await Promise.all(
          opened.frames.map(async ({ name, frame }, index) => ({
            name,
            item: group[index],
            ...(await activity(frame, 250, { own: group[index]?.own })),
          })),
        );
        for (const { name, item, asked, running, beats } of found) {
          expect(beats, `${name} ${when}: the frame was awake to be watched`).toBeGreaterThan(3);
          expect.soft(running, `${name} ${when}: running animations`).toEqual([]);
          expect
            .soft(asked, `${name} ${when}: animation frames`)
            .toBeLessThanOrEqual(framesOfPage(item, beats));
        }
      };
      await setHidden(opened, true);
      await asleep("in a hidden tab");
      await setHidden(opened, false);
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await asleep("off screen");
      expect(opened.errors).toEqual([]);
    });
  }
});

test.describe("US-MOT-43 items hold a still frame with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  for (const group of groupsOf(items, perPage)) {
    test(`${named(group)}`, async ({ page }) => {
      const opened = await openTogether(page, previews(group));
      for (const item of group.filter(({ effect }) => effect)) {
        // A component effect plays on a press.
        const { frame } = opened.frames.find(({ name }) => name === item.name) ?? {};
        await frame
          ?.getByTestId("playground-stage")
          .getByRole("button")
          .first()
          .click({ timeout: 5_000 })
          .catch(() => undefined);
      }
      await page.waitForTimeout(200);
      const pictures = () =>
        Promise.all(
          opened.frames.map(async ({ frame }, index) => {
            // A component effect's page counts its frames beside the stage, so only the stage counts.
            const shown = group[index]?.effect
              ? frame.getByTestId("playground-stage")
              : await frame.frameElement();
            return shown.screenshot({
              animations: "allow",
              style:
                "[data-motion-essential],[data-testid=frame-rate]{visibility:hidden!important}",
            });
          }),
        );
      const before = await pictures();
      for (const [index, { name, frame }] of opened.frames.entries()) {
        const { asked, running, beats } = await activity(frame, 100, {
          allowEssential: true,
          own: group[index]?.own,
        });
        expect.soft(running, `${name}: running animations`).toEqual([]);
        expect
          .soft(asked, `${name}: animation frames`)
          .toBeLessThanOrEqual(framesOfPage(group[index], beats));
      }
      const after = await pictures();
      let settled: readonly [typeof before, typeof before] | undefined;
      for (const [index, { name, frame }] of opened.frames.entries()) {
        let changed = await changedPixels(page, before[index], after[index]);
        if (changed > 0) {
          // The browser may redraw a scaled picture sharper, once. What moves is different again.
          settled ??= await (async () => {
            const first = await pictures();
            await page.waitForTimeout(300);
            return [first, await pictures()] as const;
          })();
          changed = await changedPixels(page, settled[0][index], settled[1][index]);
        }
        expect.soft(changed, `${name}: pixels that changed`).toBe(0);
        // The still frame shows the item, not an empty box.
        const shown = await frame.locator("main").first().innerHTML();
        expect.soft(shown.length, `${name}: something shows`).toBeGreaterThan(50);
      }
      expect(opened.errors).toEqual([]);
    });
  }
});

const backgrounds = items.filter(({ family }) => family === "backgrounds");

test.describe("US-MOT-43 text over a background stays readable in its quiet zone", () => {
  // Two settings of three backgrounds to a page, on a stage each.
  for (const group of groupsOf(backgrounds, perPage / 2)) {
    for (const scheme of ["light", "dark"] as const) {
      test(`${named(group)} (${scheme})`, async ({ page }) => {
        await page.emulateMedia({ colorScheme: scheme });
        const opened = await openTogether(
          page,
          group.flatMap(({ name, playground }) =>
            ["soft", "clear"].map((zone) => ({
              name: `${name} ${zone}`,
              url: `${playground}?quietZone=${zone}`,
            })),
          ),
        );
        // Two moments, as what is behind the text moves. A hidden tab holds each moment still, so
        // a page of shaders doesn't redraw while the pictures are taken.
        for (const moment of [1, 2]) {
          await page.waitForTimeout(400);
          await setHidden(opened, true);
          for (const { name, frame } of opened.frames) {
            const stage = frame.getByTestId("playground-stage");
            const least = await textContrast(
              stage.locator("[data-slot]:has([data-quiet])").first(),
            );
            expect.soft(least, `${name}, moment ${moment}`).toBeGreaterThanOrEqual(4.5);
          }
          await setHidden(opened, false);
        }
        expect(opened.errors).toEqual([]);
      });
    }
  }
});

test.describe("US-MOT-43 WebGL items fall back to a still version and log no error", () => {
  for (const group of groupsOf(tagged("webgl"), perPage)) {
    test(`without WebGL2: ${named(group)}`, async ({ page }) => {
      const opened = await openTogether(page, webglPreviews(group), { withoutWebGL: true });
      for (const { name, frame } of opened.frames)
        await expect(frame.locator(fallbackOf(name)).first(), name).toBeVisible();
      expect(opened.errors).toEqual([]);
    });

    test(`after a lost context: ${named(group)}`, async ({ page }) => {
      const opened = await openTogether(page, webglPreviews(group));
      for (const { name, frame } of opened.frames) {
        await expect
          .poll(() => frame.evaluate(() => window.libraryWatch.contexts.length), name)
          .toBeGreaterThan(0);
        await expect(frame.locator(fallbackOf(name)), name).toHaveCount(0);
        await frame.evaluate(() => {
          for (const context of window.libraryWatch.contexts)
            context.getExtension("WEBGL_lose_context")?.loseContext();
        });
        await expect(frame.locator(fallbackOf(name)).first(), name).toBeVisible();
      }
      expect(opened.errors).toEqual([]);
    });
  }
});

test.describe("US-MOT-43 particle and field items draw less for a coarse pointer", () => {
  for (const group of groupsOf(tagged("particles"), perPage)) {
    test(named(group), async ({ browser }) => {
      const amounts: number[][] = [];
      for (const coarse of [false, true]) {
        const context = await browser.newContext({
          viewport: libraryViewport,
          hasTouch: coarse,
          isMobile: coarse,
        });
        const page = await context.newPage();
        const opened = await openTogether(page, previews(group));
        expect(
          await opened.frames[0]?.frame.evaluate(() => matchMedia("(pointer: coarse)").matches),
        ).toBe(coarse);
        amounts.push(await Promise.all(opened.frames.map(({ name, frame }) => drawn(frame, name))));
        await context.close();
      }
      for (const [index, { name }] of group.entries()) {
        const [fine = 0, coarse = 0] = amounts.map((list) => list[index] ?? 0);
        expect.soft(coarse, `${name}: it draws something`).toBeGreaterThan(0);
        expect.soft(coarse, `${name}: fewer than the ${fine} with a mouse`).toBeLessThan(fine);
      }
    });
  }
});

test.describe("US-MOT-43 items the pointer drives work from the keyboard and with buttons", () => {
  for (const item of tagged("pointer", "drag", "throw")) {
    test(item.name, async ({ page }) => {
      // An effect built on the card keeps the card's slot and names itself beside it.
      const itself = `:is([data-slot="${item.name}"], [data-card="${item.name}"])`;
      const inside = page
        .locator(itself)
        .locator("button, a[href], [tabindex='0']")
        // An item that is itself the control, like a listbox, counts as well as its insides.
        .or(page.locator(`${itself}[tabindex='0']`));
      const focused = () =>
        inside.evaluateAll((list) => list.includes(document.activeElement as HTMLElement));
      // Its own example first, then each preset, for an item with controls in one of them only.
      const places = [
        { path: item.preview, ready: "main[data-ready]" },
        ...item.presets.map((preset) => ({
          path: `${item.playground}?preset=${preset}`,
          ready: "[data-testid=effect-playground][data-ready]",
        })),
      ];
      let reached = false;
      for (const { path, ready } of places) {
        await page.goto(path);
        await expect(page.locator(ready)).toBeVisible();
        if ((await inside.count()) === 0) continue;
        for (let press = 0; press < 40 && !reached; press++) {
          await page.keyboard.press("Tab");
          reached = await focused();
        }
        if (reached) break;
      }
      expect(reached, "a control inside it that Tab reaches").toBe(true);
      await page.keyboard.press("Enter");
      await expect(inside.first()).toBeVisible();
    });
  }
});
