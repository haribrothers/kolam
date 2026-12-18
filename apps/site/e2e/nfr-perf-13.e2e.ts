import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { type Browser, expect, type Page, test } from "@playwright/test";

// NFR-PERF-13: the looks showcase in the Glass look with Glass refraction, the moving highlight and an
// animated WebGL background on (a chrome header, an open overlay, a floating player, glass cards)
// keeps scrolling and opening a dialog at 50 fps or more, with INP at 200 ms or under. Chromium
// only, as refraction is. A warm-up run fills caches and compiles the page's code, then the median
// of five runs is checked, so one slow moment on a loaded machine fails nothing. Tagged @perf:
// `pnpm exec playwright test --grep @perf` runs it alone.
const require = createRequire(import.meta.url);
// The library as a classic script; init scripts run in their own scope, so it is made global.
const webVitals = `${readFileSync(path.join(path.dirname(require.resolve("web-vitals")), "web-vitals.iife.js"), "utf8")}\nwindow.webVitals = webVitals;`;

declare global {
  interface Window {
    webVitals: typeof import("web-vitals");
    inpReports: number[];
    interactions: number[];
    frameTimes: number[];
    sampling: boolean;
  }
}

const runs = 5;
const minFps = 50;
const maxInp = 200;

interface Run {
  fps: number;
  /** The slowest frame, in ms. */
  longestFrame: number;
  inp: number;
}

const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] as number;
};

async function measure(browser: Browser): Promise<Run> {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page: Page = await context.newPage();
  await page.addInitScript({ content: webVitals });
  await page.addInitScript(() => {
    window.inpReports = [];
    window.interactions = [];
    window.frameTimes = [];
    window.sampling = false;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as PerformanceEventTiming[]) {
        if (entry.interactionId) window.interactions.push(entry.duration);
      }
    }).observe({ type: "event", durationThreshold: 16, buffered: true } as PerformanceObserverInit);
    window.webVitals.onINP((metric) => window.inpReports.push(metric.value), {
      reportAllChanges: true,
      durationThreshold: 16,
    });
  });
  await page.goto("/looks");
  const rail = page.getByRole("complementary", { name: "Controls" });
  const stage = page.getByTestId("looks-stage");
  await expect(stage).toBeVisible();
  // Glass is the showcase's first look; Liquid, the moving highlight and Molten go on. Scene and
  // Effects start folded.
  await expect(stage).toHaveAttribute("data-look", "glass");
  await rail.getByRole("button", { name: "Scene", exact: true }).click();
  await rail.getByRole("button", { name: "Effects", exact: true }).click();
  await rail
    .getByRole("radiogroup", { name: "Glass material" })
    .getByRole("radio", { name: "Liquid" })
    .click();
  await rail.getByRole("button", { name: "Moving highlight" }).click();
  await rail
    .getByRole("group", { name: "Background" })
    .getByRole("button", { name: "Molten" })
    .click();
  await expect(stage.locator("[data-background-canvas=molten]")).toHaveAttribute(
    "data-running",
    "",
  );
  // Both effects are on: the header is refracted and lit.
  const chrome = stage.locator("header[data-chrome]");
  await expect
    .poll(() => chrome.evaluate((node) => (node as HTMLElement).style.backdropFilter))
    .toContain("url(");
  await expect(chrome).toHaveAttribute("data-specular", "");
  await expect(stage.locator("[data-float][data-specular]")).toHaveCount(1);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);

  // Every frame's time while the page scrolls and the dialog opens.
  await page.evaluate(() => {
    window.sampling = true;
    const tick = (time: number) => {
      window.frameTimes.push(time);
      if (window.sampling) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

  // Scroll down and back with the wheel, the pointer over the page so the light follows it.
  await page.mouse.move(640, 400);
  for (let step = 0; step < 12; step++) {
    await page.mouse.wheel(0, 120);
    await page.mouse.move(600 + step * 8, 380 + step * 6);
    await page.waitForTimeout(50);
  }
  for (let step = 0; step < 12; step++) {
    await page.mouse.wheel(0, -120);
    await page.waitForTimeout(50);
  }
  await page.waitForTimeout(200);

  // Open the dialog on the stage from the rail, let it settle, then show the menu again.
  const popup = rail.getByRole("group", { name: "Popup" });
  await popup.getByRole("button", { name: "Dialog" }).click();
  const opened = stage.locator("[data-slot=dialog-content]");
  await expect(opened).toBeVisible();
  await expect
    .poll(() => opened.evaluate((node) => (node as HTMLElement).style.backdropFilter))
    .toContain("url(");
  await page.waitForTimeout(400);
  await popup.getByRole("button", { name: "Menu" }).click();
  await expect(opened).toHaveCount(0);
  await page.waitForTimeout(300);

  const result = await page.evaluate(async () => {
    window.sampling = false;
    // Hiding the page makes web-vitals report the final INP, as a person leaving the tab would.
    await new Promise((resolve) => setTimeout(resolve, 200));
    Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
    await new Promise((resolve) => setTimeout(resolve, 100));
    const frames = window.frameTimes;
    const gaps = frames.slice(1).map((time, index) => time - (frames[index] as number));
    const span = (frames.at(-1) as number) - (frames[0] as number);
    return {
      fps: ((frames.length - 1) * 1000) / span,
      longestFrame: Math.max(...gaps),
      inp: Math.max(0, ...window.inpReports, ...window.interactions),
      reports: window.inpReports.length,
    };
  });
  await context.close();
  expect(result.reports, "INP was measured").toBeGreaterThan(0);
  return result;
}

test.describe("NFR-PERF-13 the looks showcase with glass refraction, specular and an animated background @perf", () => {
  test("scrolling and opening a dialog stay at 50 fps or more, with INP at 200 ms or under", async ({
    browser,
    browserName,
  }, testInfo) => {
    test.skip(browserName !== "chromium", "Liquid refraction runs in Chromium only.");
    test.setTimeout(240_000);
    await measure(browser);
    const measured: Run[] = [];
    for (let run = 0; run < runs; run++) measured.push(await measure(browser));
    const fps = median(measured.map((run) => run.fps));
    const inp = median(measured.map((run) => run.inp));
    await testInfo.attach("nfr-perf-13", {
      body: JSON.stringify({ fps, inp, runs: measured }, null, 2),
      contentType: "application/json",
    });
    console.log(
      `NFR-PERF-13: median ${fps.toFixed(1)} fps, median INP ${inp.toFixed(0)} ms; runs ${JSON.stringify(measured)}`,
    );
    expect(fps, `median frame rate ${fps.toFixed(1)} fps`).toBeGreaterThanOrEqual(minFps);
    expect(inp, `median INP ${inp} ms`).toBeLessThanOrEqual(maxInp);
  });
});
