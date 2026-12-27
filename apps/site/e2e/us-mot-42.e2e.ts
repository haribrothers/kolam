import { readFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { componentEffectCards } from "../src/lib/component-effects";
import { galleryEffectsOn } from "../src/lib/effects-gallery";
import { type LibraryPageId, libraryFamilyId, libraryPages } from "../src/lib/motion-library";
import { libraryItems } from "./support/library-rules";

/** The component effects this build lists have cards of their own on Interactions. */
const componentEffects = componentEffectCards(
  JSON.parse(
    await readFile(new URL("../.generated/component-effects.json", import.meta.url), "utf8"),
  ),
).length;

const released: Record<LibraryPageId, number> = {
  effects: galleryEffectsOn("effects").length,
  backgrounds: galleryEffectsOn("backgrounds").length,
  interactions: galleryEffectsOn("interactions").length + componentEffects,
};

async function open(page: Page, id: LibraryPageId, query = "") {
  await page.goto(`/${id}${query}`);
  await expect(page.locator("[data-slot=library-gallery]")).toHaveAttribute("data-ready", "");
}

const cards = (page: Page) => page.locator("[data-effect]");
const card = (page: Page, name: string) => page.locator(`[data-effect="${name}"]`);
const chips = (page: Page) => page.getByRole("group", { name: "Family" }).getByRole("button");
const chip = (page: Page, name: string) =>
  page.getByRole("group", { name: "Family" }).getByRole("button", { name, exact: true });
const search = (page: Page) => page.locator("main").getByRole("searchbox");
const address = (page: Page) => new URL(page.url()).search;

/** Animations under the locator that run and would be seen moving (not one-frame fades). */
const moving = (locator: Locator) =>
  locator.evaluate(
    (element) =>
      element
        .getAnimations({ subtree: true })
        .filter((animation) => animation.playState === "running")
        // A colour that changes, such as the card's border, isn't something that moves.
        .filter(
          (one) => !(one instanceof CSSTransition && one.transitionProperty.endsWith("color")),
        )
        .filter((animation) => {
          const timing = animation.effect?.getComputedTiming();
          return Number(timing?.duration ?? 0) > 100 || timing?.iterations === Infinity;
        }).length,
  );

const columns = (list: Locator) =>
  list.evaluate((element) => getComputedStyle(element).gridTemplateColumns.split(" ").length);

test.describe("US-MOT-42 the three pages", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  for (const id of ["effects", "backgrounds", "interactions"] as const) {
    test(`/${id} shows its title, lead, count, section tabs and family chips`, async ({ page }) => {
      await open(page, id);
      const { title, one, many, families } = libraryPages[id];
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
      await expect(page.locator("main h1 + p, main h1 ~ p").first()).not.toBeEmpty();
      const count = released[id];
      await expect(page.getByTestId("effect-count")).toHaveText(
        `${count} ${count === 1 ? one : many}`,
      );
      await expect(cards(page)).toHaveCount(count);
      const tabs = page.getByRole("tablist", { name: "Animation pages" }).getByRole("tab");
      await expect(tabs).toHaveText(["Motion", "Effects", "Backgrounds", "Interactions"]);
      await expect(tabs.filter({ hasText: title })).toHaveAttribute("aria-current", "page");
      await expect(chips(page)).toHaveText(["All", ...families.map(({ label }) => label)]);
      await expect(chip(page, "All")).toHaveAttribute("aria-pressed", "true");
      await expect(page.getByRole("switch", { name: "3D only" })).toHaveCount(
        id === "interactions" ? 0 : 1,
      );
    });
  }

  test("a family chip shows only its items and adds ?family to the address", async ({ page }) => {
    await open(page, "effects");
    await chip(page, "Text").click();
    const text = galleryEffectsOn("effects").filter(({ family }) => family === "text");
    await expect(cards(page)).toHaveCount(text.length);
    for (const { name } of text) await expect(card(page, name)).toBeVisible();
    expect(address(page)).toBe("?family=text");
    await page.reload();
    await expect(chip(page, "Text")).toHaveAttribute("aria-pressed", "true");
    await expect(cards(page)).toHaveCount(text.length);
    await chip(page, "All").click();
    await expect(cards(page)).toHaveCount(released.effects);
    expect(address(page)).toBe("");

    await open(page, "backgrounds", "?family=dots-grids");
    await expect(card(page, "pulli-field")).toBeVisible();

    await open(page, "interactions");
    await chip(page, "Component effects").click();
    await expect(cards(page)).toHaveCount(componentEffects);
    await chip(page, "Feedback").click();
    await expect(cards(page)).toHaveCount(
      galleryEffectsOn("interactions").filter(({ family }) => family === "feedback").length,
    );
    await expect(page.getByTestId("component-effects")).toHaveCount(0);
  });

  test("a family with nothing out yet is quieter, and says so when picked", async ({ page }) => {
    for (const id of ["effects", "backgrounds", "interactions"] as const) {
      await open(page, id);
      for (const { id: family, label } of libraryPages[id].families) {
        const out =
          family === "component-effects"
            ? componentEffects
            : galleryEffectsOn(id).filter((effect) => libraryFamilyId(effect) === family).length;
        if (out > 0) {
          await expect(chip(page, label)).not.toHaveAttribute("data-dimmed");
          continue;
        }
        await expect(chip(page, label)).toHaveAttribute("data-dimmed", "");
        await chip(page, label).click();
        await expect(page.getByTestId("no-matches")).toContainText(
          `Nothing in ${label} yet. Pick another family or clear the filters.`,
        );
        await page.getByRole("button", { name: "Clear filters" }).click();
        await expect(cards(page)).toHaveCount(released[id]);
      }
    }
  });

  test("3D only leaves the items tagged 3D or WebGL, or says there are none, and clears", async ({
    page,
  }) => {
    for (const id of ["effects", "backgrounds"] as const) {
      await open(page, id);
      await page.getByRole("switch", { name: "3D only" }).click();
      const deep = (await libraryItems()).filter(
        ({ playground, tags }) =>
          playground.startsWith(`/${id}/`) && tags.some((tag) => tag === "3d" || tag === "webgl"),
      ).length;
      await expect(cards(page)).toHaveCount(deep);
      expect(address(page)).toBe("?3d=1");
      if (deep === 0) {
        await expect(page.getByTestId("no-matches")).toContainText(`No 3D ${id} here yet.`);
        await page.getByRole("button", { name: "Clear filters" }).click();
      } else {
        await page.getByRole("switch", { name: "3D only" }).click();
      }
      await expect(cards(page)).toHaveCount(released[id]);
    }
  });

  test("search filters as you type, links matching presets and counts matches elsewhere", async ({
    page,
  }) => {
    await open(page, "effects");
    await search(page).fill("pop");
    const presets = page.getByTestId("found-presets");
    await expect(presets).toContainText("Presets");
    await expect(presets.getByRole("link", { name: "pop", exact: true })).toHaveAttribute(
      "href",
      "/motion/pop",
    );
    await expect(page.getByTestId("no-matches")).toContainText(
      'No effects match "pop". Try another word or clear the filters.',
    );

    await search(page).fill("ripple");
    const also = page.getByTestId("found-elsewhere");
    await expect(also).toContainText("1 on Interactions");
    await also.getByRole("link", { name: "Interactions" }).click();
    await expect(page).toHaveURL(/\/interactions\?q=ripple$/);
    await expect(search(page)).toHaveValue("ripple");
    await expect(card(page, "ripple")).toBeVisible();

    await open(page, "effects");
    await search(page).fill("glow");
    await expect(card(page, "glow-card")).toBeVisible();
    await expect(card(page, "flip-card")).toHaveCount(0);
    const left = await cards(page).count();
    expect(left).toBeLessThan(released.effects);
    await expect(page.getByTestId("effect-count")).toHaveText(
      `${left} of ${released.effects} effects`,
    );
    expect(address(page)).toBe("?q=glow");
    await page.getByRole("link", { name: /Glow card/ }).click();
    await expect(page).toHaveURL(/\/effects\/glow-card$/);
    await expect(page.getByTestId("effect-playground")).toBeVisible();
  });

  test("every background's card is wide, with its headline and lead kept readable", async ({
    page,
  }) => {
    await open(page, "backgrounds");
    const items = page.getByTestId("effect-card");
    expect(await columns(page.locator("ul").filter({ has: items }))).toBe(2);
    for (const item of await items.all()) {
      const box = await item.locator("[data-slot=effect-preview]").boundingBox();
      expect((box?.width ?? 0) / (box?.height ?? 1)).toBeGreaterThan(1.6);
      const quiet = item.locator("[data-slot=effect-preview] [data-quiet]");
      // A headline and a line under it, both with words.
      await expect(quiet.locator("> *")).toHaveText([/\w/, /\w/]);
    }
    // The dots behind the words are fainter than the ones at the edge.
    const strengths = await card(page, "pulli-field").evaluate((element) => {
      const words = element.querySelector("[data-quiet]")?.getBoundingClientRect() as DOMRect;
      const dots = [
        ...element.querySelectorAll<HTMLElement>("[data-slot=pulli-field] > [aria-hidden] > span"),
      ].map((dot) => ({
        box: dot.getBoundingClientRect(),
        opacity: Number(getComputedStyle(dot).opacity),
      }));
      const behind = dots.filter(
        ({ box }) =>
          box.right > words.left &&
          box.left < words.right &&
          box.bottom > words.top &&
          box.top < words.bottom,
      );
      return { behind: behind.map(({ opacity }) => opacity), corner: dots[0]?.opacity };
    });
    expect(strengths.behind.length).toBeGreaterThan(0);
    expect(Math.max(...strengths.behind)).toBeLessThan(0.6);
    expect(strengths.corner).toBe(1);
  });

  test("the cards on Interactions are live, by pointer and by keyboard", async ({ page }) => {
    await open(page, "interactions");
    expect(await columns(page.locator("ul").filter({ has: card(page, "kolam-check") }))).toBe(3);
    for (const item of await cards(page).all()) {
      expect(
        await item.locator("[data-slot=effect-preview]").getByRole("button").count(),
        (await item.getAttribute("data-effect")) ?? "",
      ).toBeGreaterThan(0);
    }
    const spinner = card(page, "kolam-spinner");
    await spinner.getByRole("button", { name: "Cancel" }).click();
    await expect(spinner.locator("[data-slot=kolam-spinner]")).toHaveCount(0);
    await page.keyboard.press("Enter");
    await expect(spinner.locator("[data-slot=kolam-spinner]")).toHaveCount(1);

    const pattern = card(page, "kolam-pattern");
    await pattern.getByRole("button", { name: "New project" }).focus();
    await page.keyboard.press("Space");
    await expect(pattern).toContainText("Your first project");
    await expect(pattern.getByRole("button", { name: "Clear" })).toBeFocused();

    const check = card(page, "kolam-check");
    await check.getByRole("button", { name: "Publish again" }).click();
    await expect(check.locator("[data-slot=kolam-check]")).not.toHaveAttribute("data-drawn");
    await expect(check.locator("[data-slot=kolam-check]")).toHaveAttribute("data-drawn", "");

    const save = card(page, "specular").getByRole("button", { name: "Save" });
    await save.click();
    await expect(card(page, "specular").getByRole("button", { name: "Saved" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    await check.getByRole("link", { name: "Kolam check" }).click();
    await expect(page).toHaveURL(/\/interactions\/kolam-check$/);
    await expect(page.getByTestId("effect-playground")).toBeVisible();
  });
});

test.describe("US-MOT-42 the component moments", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  const moment = (page: Page, name: string) => page.locator(`[data-moment="${name}"]`);

  test("lists each moment with the components that read it and a demo that uses one", async ({
    page,
  }) => {
    await open(page, "interactions");
    const section = page.getByTestId("component-moments");
    await expect(section.getByRole("heading", { level: 2 })).toHaveText("Component moments");
    const rows = section.getByTestId("component-moment");
    await expect(page.getByTestId("component-moment-count")).toHaveText(
      `${await rows.count()} moments`,
    );
    for (const row of await rows.all()) {
      expect(await row.locator("[data-slot=read-by] a").count()).toBeGreaterThan(0);
      await expect(row.locator("[data-slot=moment-demo]")).not.toBeEmpty();
    }
    await expect(moment(page, "press-scale").locator("[data-slot=read-by] a")).toHaveText([
      "Button",
      "Toggle",
      "Toggle group",
    ]);
  });

  test("the demos open, move and tick the real components", async ({ page }) => {
    await open(page, "interactions");
    await moment(page, "dialog-enter-scale").getByRole("button").click();
    const dialog = page.getByRole("dialog", { name: "Publish theme?" });
    await expect(dialog).toBeVisible();
    expect(
      await dialog.evaluate((element) =>
        getComputedStyle(element).getPropertyValue("--dialog-enter-scale").trim(),
      ),
    ).toMatch(/^0?\.8$/);
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();

    await moment(page, "overlay-enter-y").getByRole("button").click();
    await expect(page.getByRole("menuitem", { name: "Rename" })).toBeVisible();
    await page.keyboard.press("Escape");
    await moment(page, "sheet-enter-distance").getByRole("button").click();
    await expect(page.getByRole("dialog", { name: "Filters" })).toBeVisible();
    await page.keyboard.press("Escape");
    await moment(page, "toast-enter-y").getByRole("button").click();
    await expect(page.locator("[data-slot=toast]").getByText("Changes saved")).toBeVisible();

    const toggle = moment(page, "switch-thumb-stretch").getByRole("switch");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-checked", "true");
    const box = moment(page, "check-draw-duration").getByRole("checkbox");
    await box.click();
    await expect(box).toBeChecked();
    const tab = moment(page, "indicator-ease").getByRole("tab", { name: "Activity" });
    await tab.click();
    await expect(tab).toHaveAttribute("aria-selected", "true");
    await moment(page, "expand-duration").getByRole("button").click();
    await expect(page.getByText("No. The Figma kit is optional.")).toBeVisible();
  });
});

test.describe("US-MOT-42 when previews play", () => {
  test.use({ viewport: { width: 1440, height: 1600 } });

  test("nothing plays at rest or off screen on any of the pages", async ({ page }) => {
    for (const id of ["backgrounds", "interactions"] as const) {
      await open(page, id);
      await expect(page.locator("[data-effect][data-playing]")).toHaveCount(0);
      await expect.poll(() => moving(page.locator("main")), id).toBe(0);
    }
    const spinner = card(page, "kolam-spinner");
    await spinner.getByRole("button").focus();
    await expect(spinner).toHaveAttribute("data-playing", "");
    await page.evaluate(() => {
      document.querySelector("main")?.style.setProperty("padding-bottom", "400vh");
      window.scrollTo(0, document.documentElement.scrollHeight);
    });
    await expect(spinner).not.toHaveAttribute("data-playing");
    await expect.poll(() => moving(spinner)).toBe(0);
  });

  test("with reduced motion every preview stays still, hovered or used", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const id of ["effects", "backgrounds", "interactions"] as const) {
      await open(page, id);
      for (const item of await cards(page).all()) {
        await item.hover();
        await expect(item).not.toHaveAttribute("data-playing");
        // The card's border still changes colour; nothing else may run.
        await expect
          .poll(() => moving(item), (await item.getAttribute("data-effect")) ?? "")
          .toBe(0);
      }
    }
    // Its button still works.
    const pattern = card(page, "kolam-pattern");
    await pattern.getByRole("button", { name: "New project" }).click();
    await expect(pattern).toContainText("Your first project");
    await expect.poll(() => moving(pattern)).toBe(0);
  });
});

test.describe("US-MOT-42 on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("one column, nothing wider than the screen, and a tap works the first time", async ({
    page,
  }) => {
    for (const id of ["effects", "backgrounds", "interactions"] as const) {
      await open(page, id);
      expect(
        await columns(
          page
            .locator("ul")
            .filter({ has: cards(page) })
            .first(),
        ),
      ).toBe(1);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
        id,
      ).toBeLessThanOrEqual(0);
    }
    const ripple = card(page, "ripple");
    await page.addStyleTag({ content: ":root{--ripple-duration:5s}" });
    await ripple.scrollIntoViewIfNeeded();
    await expect(ripple).toHaveAttribute("data-playing", "");
    await expect(ripple).not.toHaveAttribute("data-playing", "", { timeout: 5000 });
    const inks = ripple.locator('[data-slot="ripple-ink"]');
    const before = await inks.count();
    await ripple.getByRole("button", { name: "Save changes" }).tap();
    await expect.poll(() => inks.count()).toBeGreaterThan(before);
  });
});

test.describe("US-MOT-42 accessibility", () => {
  for (const scheme of ["light", "dark"] as const) {
    for (const width of [1440, 390]) {
      test(`the three pages have no axe violations (${scheme}, ${width} px)`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.emulateMedia({ colorScheme: scheme });
        for (const id of ["effects", "backgrounds", "interactions"] as const) {
          await open(page, id);
          const results = await new AxeBuilder({ page }).analyze();
          expect(results.violations, id).toEqual([]);
        }
        await open(page, "effects", "?family=scroll&q=tilt");
        const results = await new AxeBuilder({ page }).analyze();
        expect(results.violations, "no matches").toEqual([]);
      });
    }
  }
});
