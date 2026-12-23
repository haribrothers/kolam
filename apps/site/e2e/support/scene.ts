import { expect, type Locator, type Page } from "@playwright/test";

/** What the browser tests of the 3D scenes share: drawn frames, turns and throws. */

/** Counts what is drawn with WebGL on this page from now on. Call it before opening the page. */
export const countDraws = (page: Page) =>
  page.addInitScript(() => {
    const counted = window as unknown as { sceneDraws: number };
    counted.sceneDraws = 0;
    const kind = WebGL2RenderingContext.prototype;
    for (const name of [
      "drawArrays",
      "drawElements",
      "drawArraysInstanced",
      "drawElementsInstanced",
    ] as const) {
      const draw = kind[name] as (...args: unknown[]) => void;
      Object.assign(kind, {
        [name](this: WebGL2RenderingContext, ...args: unknown[]) {
          counted.sceneDraws++;
          return draw.apply(this, args);
        },
      });
    }
  });

/** How often something is drawn within the next 12 frames of the page. */
export const drawsInFrames = (page: Page) =>
  page.evaluate(async () => {
    const counted = window as unknown as { sceneDraws: number };
    const before = counted.sceneDraws;
    for (let frame = 0; frame < 12; frame++) {
      await new Promise((done) => requestAnimationFrame(done));
    }
    return counted.sceneDraws - before;
  });

/** Waits until the scene has drawn its first frame. */
export const sceneReady = (scene: Locator) =>
  expect(scene).toHaveAttribute("data-state", "ready", { timeout: 20_000 });

/** Makes the page one whose browser has no WebGL2. Call it before opening the page. */
export const withoutWebGL = (page: Page) =>
  page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext as (...args: unknown[]) => unknown;
    Object.assign(HTMLCanvasElement.prototype, {
      getContext(this: HTMLCanvasElement, kind: string, ...rest: unknown[]) {
        return kind.startsWith("webgl") ? null : get.call(this, kind, ...rest);
      },
    });
  });

/** Tells the page that its tab is hidden, or shows again. */
export const setTabHidden = (page: Page, hidden: boolean) =>
  page.evaluate((now) => {
    Object.defineProperty(document, "hidden", { configurable: true, get: () => now });
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      get: () => (now ? "hidden" : "visible"),
    });
    document.dispatchEvent(new Event("visibilitychange"));
  }, hidden);
