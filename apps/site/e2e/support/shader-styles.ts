import { expect, type Page, test } from "@playwright/test";
import type { z } from "zod";
import { expectCode, openAnimation, showRail } from "./animation-playground";
import {
  flashes,
  groupsOf,
  libraryViewport,
  openTogether,
  perPage,
  setHidden,
} from "./library-rules";
import { lookAfter, unhurried } from "./page-clock";
import { apart, apartWhereLit, drawing, onStage, patches, settled, speedOf } from "./patches";
import { textContrast } from "./quiet";

/** The browser tests every shader background with several styles passes, one set for each item. */
export interface ShaderStyles {
  /** The story its test names start with, US-MOT-46 unless told. */
  story?: string;
  item: string;
  /** Its component's name in the code it shows. */
  component: string;
  /** The attribute that says which style is on the stage. */
  mark: string;
  /** Each style, and the preset made for it. */
  homes: Readonly<Record<string, string>>;
  presets: Readonly<Record<string, object>>;
  controls: z.ZodObject;
  controlsByStyle: Readonly<Record<string, readonly string[]>>;
  /** Controls that mean something only while another prop has this value. */
  onlyWith?: { prop: string; value: string; controls: readonly string[]; also?: string };
  /** For each style, the controls it hides until the address says this too, such as `cell=cube`. */
  needs?: Readonly<Record<string, Readonly<Record<string, string>>>>;
  /**
   * Controls that a still frame in coarse patches can't show, such as how it moves or answers, or a
   * fine grain. The item's own tests look at these.
   */
  unseen?: readonly string[];
  /** The prop that chooses the style. */
  prop?: string;
  /** Most of the box is empty, so two pictures are compared where either of them is lit. */
  sparse?: boolean;
  /** Settings its pointer and click tests start from, such as one that turns the pointer on. */
  touch?: string;
  /** Styles whose click leaves another picture behind, such as a new channel. */
  lasting?: readonly string[];
  /** Styles drawn on a 2D canvas, which need no WebGL2 and so have no still version. */
  canvas?: readonly string[];
  /** Styles that never come back to the same picture, such as specks the pointer pushed away. */
  restless?: readonly string[];
  /** Styles of fine specks, whose answer to the pointer is judged where something is lit. */
  specks?: readonly string[];
}

const titled = (name: string) =>
  `${name.charAt(0).toUpperCase()}${name.slice(1).replaceAll("-", " ")}`;

/** Opens a background by itself, with no text over it. */
export async function openAlone(page: Page, item: string, query: string) {
  await unhurried(page);
  await openAnimation(page, `/backgrounds/${item}/playground?${query}`);
  const field = onStage(page, item);
  await drawing(field);
  await field.evaluate((element) => {
    for (const child of element.children)
      if (!child.matches("[aria-hidden=true]")) (child as HTMLElement).style.opacity = "0";
  });
  return field;
}

/** How long after a click it is looked at, in ms: some answers start slowly, others are short. */
const moments = [150, 350, 700];

/** What changes nothing in a still frame: how it moves and what it answers. */
const moving = [
  "quality",
  "paused",
  "speed",
  "followPointer",
  "pointerEffect",
  "pointerPull",
  "pointerSize",
  "pointerLag",
  "clickEffect",
  "entrance",
  "afterglow",
];

export function testShaderStyles({
  story = "US-MOT-46",
  item,
  component,
  mark,
  homes,
  presets,
  controls,
  controlsByStyle,
  onlyWith,
  needs: alsoNeeds = {},
  unseen = [],
  prop = "style",
  sparse = false,
  touch = "",
  lasting = [],
  canvas = [],
  restless = [],
  specks = [],
}: ShaderStyles) {
  const address = `/backgrounds/${item}/playground`;
  const styles = Object.keys(homes);
  const kinds = styles.map((name) => ({ name, url: `${address}?${prop}=${name}` }));
  const named = Object.keys(presets).map((name) => ({ name, url: `${address}?preset=${name}` }));
  /** Those controls of a style, or none if its own preset shows them already. */
  const needy = (style: string) => {
    const home = presets[homes[style] ?? ""] as Record<string, unknown> | undefined;
    return onlyWith && home?.[onlyWith.prop] !== onlyWith.value ? onlyWith.controls : [];
  };
  /** What the address must say for a control of a style to show, or nothing. */
  const asks = (style: string, name: string) => {
    if (onlyWith && needy(style).includes(name))
      return `&${onlyWith.prop}=${onlyWith.value}${onlyWith.also ? `&${onlyWith.also}` : ""}`;
    const own = alsoNeeds[style]?.[name];
    return own ? `&${own}` : "";
  };
  const at = (root: Parameters<typeof onStage>[0]) => onStage(root, item);
  const unlike = sparse ? apartWhereLit : apart;

  test.describe(`${story} ${item}: every style`, () => {
    test.use({ viewport: libraryViewport });

    for (const scheme of ["light", "dark"] as const) {
      test(`is told apart at a glance, and none flashes (${scheme})`, async ({ page }) => {
        await page.emulateMedia({ colorScheme: scheme });
        // At three moments: two styles that move can look alike for one of them.
        const seen: number[][][][] = [];
        for (const group of groupsOf(kinds, perPage)) {
          const opened = await openTogether(page, group);
          for (const { frame } of opened.frames) await drawing(at(frame));
          expect(await flashes(page, opened, 4_000)).toEqual([]);
          const pictures: number[][][][] = opened.frames.map(() => []);
          for (let moment = 0; moment < 3; moment++) {
            if (moment > 0) {
              await setHidden(opened, false);
              await page.waitForTimeout(700);
            }
            await setHidden(opened, true);
            for (const [i, { frame }] of opened.frames.entries())
              pictures[i]?.push(await patches(at(frame)));
          }
          seen.push(...pictures);
          expect(opened.errors).toEqual([]);
          await page.unroute("**/library-rules");
        }
        for (const [i, one] of seen.entries())
          for (const [j, other] of seen.slice(i + 1).entries())
            expect
              .soft(
                Math.max(...one.map((picture, moment) => unlike(picture, other[moment] ?? []))),
                `${styles[i]} and ${styles[i + 1 + j]}`,
              )
              .toBeGreaterThan(5);
      });

      test(`leaves the text readable in every preset (${scheme})`, async ({ page }) => {
        test.slow();
        await page.emulateMedia({ colorScheme: scheme });
        for (const group of groupsOf(named, perPage)) {
          const opened = await openTogether(page, group);
          for (const { frame } of opened.frames) await drawing(at(frame));
          await page.waitForTimeout(1_000);
          await setHidden(opened, true);
          for (const { name, frame } of opened.frames)
            expect.soft(await textContrast(at(frame)), name).toBeGreaterThanOrEqual(4.5);
          await page.unroute("**/library-rules");
        }
      });
    }

    test("shows a still version without WebGL2, and no error", async ({ page }) => {
      for (const group of groupsOf(kinds, perPage)) {
        const opened = await openTogether(page, group, { withoutWebGL: true });
        for (const [i, { name, frame }] of opened.frames.entries()) {
          if (canvas.includes(group[i]?.name ?? "")) {
            await expect(at(frame).locator("canvas"), name).toHaveCount(1);
            continue;
          }
          await expect(at(frame).locator("[data-fallback]"), name).toBeVisible();
          await expect(at(frame).locator("canvas"), name).toHaveCount(0);
        }
        expect(opened.errors).toEqual([]);
        await page.unroute("**/library-rules");
      }
    });

    test("holds one still frame with reduced motion, the same each time", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      const look = async () => {
        const seen: number[][][] = [];
        for (const group of groupsOf(kinds, perPage)) {
          const opened = await openTogether(page, group);
          for (const { name, frame } of opened.frames) {
            const field = at(frame);
            await drawing(field);
            await expect(field, name).toHaveAttribute("data-still", "");
            const before = await patches(field);
            await field.hover({ position: { x: 60, y: 60 } });
            await field.click({ position: { x: 90, y: 60 } });
            expect.soft(apart(before, await patches(field)), name).toBe(0);
            seen.push(before);
          }
          await page.unroute("**/library-rules");
        }
        return seen;
      };
      expect(await look()).toEqual(await look());
    });

    for (const style of styles)
      test(`${style}: every control it shows changes the picture`, async ({ page }) => {
        test.slow();
        await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "dark" });
        const tries = (controlsByStyle[style] ?? [])
          .filter(
            (name) =>
              name !== prop &&
              !name.startsWith("quiet") &&
              !moving.includes(name) &&
              !unseen.includes(name),
          )
          .flatMap((name) => {
            const field = (controls.shape[name] as z.ZodDefault).unwrap() as {
              options?: string[];
              minValue?: number | null;
              maxValue?: number | null;
            };
            // Every colour control offers the theme's colours by name.
            const values = field.options?.includes("accent")
              ? ["%2300ff66"]
              : (field.options ??
                (typeof field.minValue === "number"
                  ? [field.minValue, field.maxValue]
                  : [true, false]));
            return values.map((value) => ({
              name,
              needs: asks(style, name),
              url: `${address}?${prop}=${style}&quietZone=off&${name}=${value}${asks(style, name)}`,
            }));
          });
        const plain = (needs: string) => ({
          name: "",
          needs,
          url: `${address}?${prop}=${style}&quietZone=off${needs}`,
        });
        const most: Record<string, number> = {};
        const rest = new Map<string, number[][]>();
        const first = [...new Set(["", ...tries.map(({ needs }) => needs)])].map(plain);
        for (const group of groupsOf([...first, ...tries], perPage)) {
          const opened = await openTogether(page, group);
          for (const [i, { name, frame }] of opened.frames.entries()) {
            const needs = group[i]?.needs ?? "";
            await drawing(at(frame));
            const picture = await patches(at(frame));
            if (name) most[name] = Math.max(most[name] ?? 0, apart(rest.get(needs) ?? [], picture));
            else rest.set(needs, picture);
          }
          await page.unroute("**/library-rules");
        }
        for (const [name, change] of Object.entries(most))
          expect.soft(change, name).toBeGreaterThan(0.25);
      });

    test("every preset has a look of its own", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "dark" });
      const seen: [string, number[][]][] = [];
      for (const group of groupsOf(named, perPage)) {
        const opened = await openTogether(page, group);
        for (const { name, frame } of opened.frames) {
          await drawing(at(frame));
          const picture = await patches(at(frame));
          // Small specks look more alike on the small canvas a slow computer draws.
          for (const [other, one] of seen)
            expect.soft(unlike(one, picture), `${name} and ${other}`).toBeGreaterThan(3.5);
          seen.push([name, picture]);
        }
        await page.unroute("**/library-rules");
      }
    });
  });

  test.describe(`${story} ${item}: the pointer and a click`, () => {
    test.use({ colorScheme: "dark" });

    for (const style of styles)
      test(`${style} answers them, and eases back`, async ({ page }) => {
        test.slow();
        const field = await openAlone(
          page,
          item,
          `${prop}=${style}&speed=0&entrance=false&grain=0${touch && `&${touch}`}`,
        );
        const box = await field.boundingBox();
        if (!box) throw new Error("no box");
        const away = () => page.mouse.move(box.x + box.width / 2, box.y + box.height + 200);
        const width = () =>
          field.locator("canvas").evaluate((canvas: HTMLCanvasElement) => canvas.width);
        // Fine specks are looked at in small patches, where the few that are lit can be seen.
        const fine = specks.includes(style);
        const look = () => (fine ? patches(field, 96, 48) : patches(field));
        const still = async () => {
          const picture = await settled(field);
          return fine ? look() : picture;
        };
        let [rest, touched, size] = [[] as number[][], [] as number[][], 0];
        // Pictures drawn at two sizes can't be compared, so a busy computer that has just come down
        // to a smaller one starts again from there. It never goes back up.
        do {
          await away();
          rest = await still();
          size = await width();
          await page.mouse.move(box.x + box.width * 0.25, box.y + box.height * 0.5);
          await page.mouse.move(box.x + box.width * 0.35, box.y + box.height * 0.6, { steps: 8 });
          touched = await still();
        } while ((await width()) !== size);
        const differ = fine ? apartWhereLit : apart;
        expect(differ(rest, touched), "the pointer").toBeGreaterThan(0.4);
        const easesBack = async () => {
          await away();
          if (restless.includes(style)) return;
          await expect
            .poll(async () => differ(rest, await look()), { timeout: 30_000 })
            .toBeLessThan(differ(rest, touched) / 3);
        };
        if (lasting.includes(style)) {
          await easesBack();
          await page.mouse.move(box.x + box.width * 0.35, box.y + box.height * 0.6);
          touched = await still();
        }
        const click = () => page.mouse.down().then(() => page.mouse.up());
        const clicked: number[] = [];
        for (const ms of moments)
          clicked.push(differ(touched, await lookAfter(page, click, ms, look)));
        expect(Math.max(...clicked), "a click").toBeGreaterThan(0.4);
        if (lasting.includes(style)) return;
        await easesBack();
      });

    test("a tap does it on a touch screen, in every style", async ({ browser }) => {
      test.slow();
      const context = await browser.newContext({
        hasTouch: true,
        isMobile: true,
        viewport: { width: 390, height: 844 },
        colorScheme: "dark",
      });
      const page = await context.newPage();
      for (const style of styles) {
        const field = await openAlone(
          page,
          item,
          `${prop}=${style}&speed=0&entrance=false&grain=0${touch && `&${touch}`}`,
        );
        const fine = specks.includes(style);
        const look = () => (fine ? patches(field, 96, 48) : patches(field));
        const settledOnce = await settled(field);
        const rest = fine ? await look() : settledOnce;
        const box = await field.boundingBox();
        if (!box) throw new Error("no box");
        const tap = () => page.touchscreen.tap(box.x + box.width / 2, box.y + box.height * 0.4);
        const tapped: number[] = [];
        for (const ms of moments)
          tapped.push((fine ? apartWhereLit : apart)(rest, await lookAfter(page, tap, ms, look)));
        expect(Math.max(...tapped), style).toBeGreaterThan(0.3);
      }
      await context.close();
    });

    test("paused holds the picture where it is", async ({ page }) => {
      const field = await openAlone(page, item, "paused=true");
      await expect(field).toHaveAttribute("data-paused", "");
      const first = await patches(field);
      await page.waitForTimeout(700);
      expect(apart(first, await patches(field))).toBe(0);
    });
  });

  test.describe(`${story} ${item}: its playground`, () => {
    test("shows only the controls the style uses, under headings", async ({ page }) => {
      await openAnimation(page, address);
      const rail = await showRail(page, "Props");
      expect(await rail.getByRole("heading", { level: 3 }).count()).toBeGreaterThan(4);
      for (const [index, style] of styles.entries()) {
        if (index > 0) {
          const choice = { name: titled(style), exact: true };
          // A few choices are buttons side by side, and more of them a list.
          const side = rail.getByRole("radiogroup", { name: titled(prop), exact: true });
          if (await side.count()) await side.getByRole("radio", choice).click();
          else {
            await rail.getByRole("combobox", { name: titled(prop), exact: true }).click();
            await page.getByRole("option", choice).click();
          }
        }
        await expect(at(page)).toHaveAttribute(mark, style);
        await expect(rail.getByRole("combobox", { name: "Preset" })).toHaveText(
          titled(homes[style] ?? ""),
        );
        const shown = () =>
          rail.locator("[data-control]").evaluateAll((all) =>
            all
              .map((one) => one.getAttribute("data-control") ?? "")
              .filter((name) => name !== "preset")
              .sort(),
          );
        const expected = (controlsByStyle[style] ?? []).filter((name) => asks(style, name) === "");
        // Those of the last style may still be on their way out.
        await expect.poll(shown, style).toEqual([...expected].sort());
      }
      // An item with one style has nothing to choose.
      if (styles.length > 1)
        await expectCode(page, `<${component} preset="${homes[styles.at(-1) ?? ""]}">`);
    });
  });

  // The speed rule for every item measures the default only, so each style and preset is measured
  // here: 50 fps for five seconds and no long task, on a processor slowed four times.
  test.describe(`${story} ${item}: every preset keeps its speed`, () => {
    test.describe.configure({ mode: "default", retries: 0 });
    test.use({ viewport: { width: 1280, height: 800 } });

    for (const { name, url } of named)
      test(`${name} keeps 50 fps for 5 s with no long task @perf`, async ({ page }) => {
        await openAnimation(page, url);
        await drawing(at(page));
        const { fps, longest, size } = await speedOf(page, at(page));
        test.info().annotations.push({
          type: "measured",
          description: `${Math.round(fps)} fps, longest task ${Math.round(longest)} ms, ${size}`,
        });
        expect.soft(fps, `frames a second at ${size}`).toBeGreaterThanOrEqual(50);
        expect.soft(longest, "the longest task, in ms").toBeLessThanOrEqual(50);
      });
  });
}
