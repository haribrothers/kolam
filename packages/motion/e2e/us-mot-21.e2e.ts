import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { Motion, MotionList } from "../src";

/** Scrolls so that this share of the element's height shows at the bottom of the screen. */
async function showShare(locator: Locator, share: number) {
  await locator.evaluate((element, share) => {
    const box = element.getBoundingClientRect();
    const top = window.scrollY + box.top;
    window.scrollTo(0, top - window.innerHeight + box.height * share);
  }, share);
}

/** Scrolls the element a whole screen out of view, above the top. */
async function scrollPast(locator: Locator) {
  await locator.evaluate((element) => {
    const box = element.getBoundingClientRect();
    window.scrollTo(0, window.scrollY + box.bottom + window.innerHeight);
  });
}

function state(locator: Locator) {
  return locator.evaluate((element) => {
    const [animation] = element.getAnimations();
    return {
      waiting: element.getAttribute("data-motion-in-view"),
      opacity: getComputedStyle(element).opacity,
      name: getComputedStyle(element).animationName,
      playState: animation?.playState ?? null,
      time: Number(animation?.currentTime ?? 0),
    };
  });
}

async function open(page: Page) {
  await page.goto("/?scene=in-view");
  await expect(page.locator("[data-ready]")).toBeAttached();
}

test.describe("US-MOT-21", () => {
  test("plays once when 25% of the element comes into view", async ({ page }) => {
    await open(page);
    const below = page.getByTestId("below");
    expect(await state(below)).toMatchObject({ waiting: "waiting", opacity: "0", name: "none" });

    await showShare(below, 0.1);
    await page.waitForTimeout(300);
    expect((await state(below)).waiting).toBe("waiting");

    await showShare(below, 0.3);
    await expect.poll(async () => (await state(below)).waiting).toBeNull();
    expect(await state(below)).toMatchObject({ name: "k-fade-up", playState: "running" });

    // It doesn't play again after leaving and coming back.
    await expect.poll(async () => (await state(below)).playState).toBe("finished");
    await scrollPast(below);
    await page.waitForTimeout(200);
    await showShare(below, 1);
    await page.waitForTimeout(200);
    expect(await state(below)).toMatchObject({
      waiting: null,
      playState: "finished",
      opacity: "1",
    });
  });

  test("a list that comes into view staggers its items in", async ({ page }) => {
    await open(page);
    const list = page.getByTestId("list");
    expect(await list.getAttribute("data-motion-in-view")).toBe("waiting");
    const first = list.locator("li").first();
    expect(await first.evaluate((el) => getComputedStyle(el).opacity)).toBe("0");
    await showShare(list, 0.5);
    await expect.poll(() => list.getAttribute("data-motion-in-view")).toBeNull();
    const rows = await list
      .locator(":scope > li")
      .evaluateAll((items) =>
        items.map((item) => [
          getComputedStyle(item).animationName,
          getComputedStyle(item).animationDelay,
        ]),
      );
    expect(rows).toEqual([
      ["k-fade-up", "0s"],
      ["k-fade-up", "0.04s"],
      ["k-fade-up", "0.08s"],
      ["k-fade-up", "0.12s"],
      ["k-fade-up", "0.16s"],
    ]);
  });

  test("with once={false} it plays again each time it comes back into view", async ({ page }) => {
    await open(page);
    const again = page.getByTestId("again");
    await showShare(again, 1);
    await expect.poll(async () => (await state(again)).waiting).toBeNull();
    await expect.poll(async () => (await state(again)).playState).toBe("finished");
    await scrollPast(again);
    await expect.poll(async () => (await state(again)).waiting).toBe("waiting");
    await showShare(again, 1);
    await expect.poll(async () => (await state(again)).waiting).toBeNull();
    const replay = await state(again);
    expect(replay.name).toBe("k-fade-up");
    expect(replay.time).toBeLessThan(200);
  });

  test("an element in view when the page loads plays straight away and is never hidden", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const marks: string[] = [];
      (window as unknown as { marks: string[] }).marks = marks;
      new MutationObserver((records) => {
        for (const record of records) {
          const target = record.target as Element;
          if (target.getAttribute("data-testid") === "top") {
            marks.push(String(target.getAttribute("data-motion-in-view")));
          }
        }
      }).observe(document, { subtree: true, attributeFilter: ["data-motion-in-view"] });
    });
    await open(page);
    const top = page.getByTestId("top");
    expect((await state(top)).name).toBe("k-fade-up");
    expect(await page.evaluate(() => (window as unknown as { marks: string[] }).marks)).toEqual([]);
  });

  test("a JavaScript preset plays when it comes into view", async ({ page }) => {
    const scripts: string[] = [];
    page.on("request", (request) => {
      if (request.resourceType() === "script") scripts.push(request.url());
    });
    await open(page);
    const pop = page.getByTestId("pop");
    await page.waitForTimeout(300);
    expect(scripts.filter((url) => url.includes("motion-library"))).toEqual([]);
    await showShare(pop, 1);
    await expect.poll(() => scripts.filter((url) => url.includes("motion-library")).length).toBe(1);
    await expect.poll(async () => (await state(pop)).opacity).toBe("1");
  });

  test("a printed page shows content that is waiting to come into view", async ({ page }) => {
    await open(page);
    const below = page.getByTestId("below");
    expect((await state(below)).waiting).toBe("waiting");
    await page.emulateMedia({ media: "print" });
    expect((await state(below)).opacity).toBe("1");
  });

  test.describe("with reduced motion", () => {
    test.use({ reducedMotion: "reduce" });

    test("plays the reduced form when it comes into view", async ({ page }) => {
      await open(page);
      const below = page.getByTestId("below");
      expect((await state(below)).waiting).toBe("waiting");
      await showShare(below, 1);
      await expect.poll(async () => (await state(below)).waiting).toBeNull();
      expect(
        await below.evaluate((el) => [
          getComputedStyle(el).animationName,
          getComputedStyle(el).animationDuration,
        ]),
      ).toEqual(["k-fade", "0.12s"]);
    });
  });

  test.describe("without JavaScript", () => {
    test.use({ javaScriptEnabled: false });

    test("server-rendered in-view content is visible and never left hidden", async ({ page }) => {
      const css = await Promise.all(
        ["../node_modules/@kolamui/tokens/dist/kolam.css", "../src/styles.css"].map((file) =>
          readFile(fileURLToPath(new URL(file, import.meta.url)), "utf8"),
        ),
      );
      const html = renderToString(
        createElement(
          "main",
          null,
          createElement("div", { style: { height: "150vh" } }),
          createElement(Motion, { preset: "fade-up", trigger: "in-view", id: "card" }, "Card"),
          createElement(
            MotionList,
            { preset: "fade-up", trigger: "in-view", id: "list" },
            createElement("p", null, "Row"),
          ),
        ),
      );
      expect(html).not.toContain("data-motion-in-view");
      await page.setContent(`<style>${css.join("\n")}</style>${html}`);
      await page.waitForTimeout(400);
      for (const selector of ["#card", "#list > p"]) {
        expect(await page.locator(selector).evaluate((el) => getComputedStyle(el).opacity)).toBe(
          "1",
        );
      }
    });
  });
});
