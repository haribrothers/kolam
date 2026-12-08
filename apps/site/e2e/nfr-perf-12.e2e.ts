import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { expect, test } from "@playwright/test";

// Interaction to next paint on the message scroller under load: 500 messages while a reply
// streams in at 50 tokens a second, measured with web-vitals while the person scrolls and types.
// The Playwright trace of every run is kept with the test's results.
test.use({ trace: "on" });
const require = createRequire(import.meta.url);
// The library as a classic script; init scripts run in their own scope, so it is made global.
const webVitals = `${readFileSync(path.join(path.dirname(require.resolve("web-vitals")), "web-vitals.iife.js"), "utf8")}\nwindow.webVitals = webVitals;`;

declare global {
  interface Window {
    webVitals: typeof import("web-vitals");
    inpReports: number[];
    interactions: number[];
  }
}

test.describe("US-CMP-48 NFR-PERF-12 message scroller under load", () => {
  test("keeps INP at or under 200 ms with 500 messages while 50 tokens a second stream in", async ({
    page,
  }, testInfo) => {
    test.slow();
    await page.addInitScript({ content: webVitals });
    await page.addInitScript(() => {
      window.inpReports = [];
      window.interactions = [];
      // Every interaction's latency, so the test knows it measured some.
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as PerformanceEventTiming[]) {
          if (entry.interactionId) window.interactions.push(entry.duration);
        }
      }).observe({
        type: "event",
        durationThreshold: 16,
        buffered: true,
      } as PerformanceObserverInit);
      window.webVitals.onINP((metric) => window.inpReports.push(metric.value), {
        reportAllChanges: true,
        durationThreshold: 16,
      });
    });

    await page.goto("/preview/message-scroller?example=long-conversation");
    await expect(page.locator("main[data-ready]")).toBeVisible();
    const log = page.getByRole("log", { name: "Conversation" });
    const messages = log.locator("[data-slot=message]");
    await expect(messages).toHaveCount(500, { timeout: 30_000 });
    await expect(log.locator("[data-slot=message-content][data-markdown]").first()).toBeAttached({
      timeout: 15_000,
    });

    // Start a reply streaming at 50 tokens a second.
    const field = page.getByRole("textbox", { name: "Message" });
    await field.click();
    await page.keyboard.type("Summarise the quarter", { delay: 30 });
    await page.getByRole("button", { name: "Send" }).click();
    const reply = log.locator("[data-slot=message][data-streaming]");
    await expect(reply).toHaveCount(1);

    // While it streams: scroll the conversation up and down, type and jump back.
    const box = (await log.boundingBox()) as {
      x: number;
      y: number;
      width: number;
      height: number;
    };
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    for (let i = 0; i < 6; i++) {
      await page.mouse.wheel(0, -400);
      await page.waitForTimeout(80);
    }
    await field.click();
    await page.keyboard.type("And what about next quarter?", { delay: 40 });
    for (let i = 0; i < 3; i++) {
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.wheel(0, 300);
      await page.waitForTimeout(80);
    }
    const jump = page.locator("[data-scroller-jump]");
    if (await jump.isVisible()) await jump.click();
    await field.click();
    await page.keyboard.type(" Keep it short.", { delay: 40 });
    // The reply was still streaming the whole time.
    await expect(reply).toHaveCount(1);

    // Hiding the page makes web-vitals report the final INP, as a person leaving the tab would.
    const { reports, interactions } = await page.evaluate(async () => {
      await new Promise((resolve) => setTimeout(resolve, 500));
      Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
      document.dispatchEvent(new Event("visibilitychange"));
      await new Promise((resolve) => setTimeout(resolve, 100));
      return { reports: window.inpReports, interactions: window.interactions };
    });
    await testInfo.attach("inp", {
      body: JSON.stringify({ reports, interactions }, null, 2),
      contentType: "application/json",
    });

    // web-vitals reports once there is an interaction, falling back to the first one's delay
    // when none takes 16 ms or more.
    expect(reports.length, "INP was measured").toBeGreaterThan(0);
    const inp = Math.max(...reports);
    expect(inp, `INP ${inp} ms`).toBeLessThanOrEqual(200);
    // With this few interactions INP is the slowest one; check every one all the same.
    expect(Math.max(0, ...interactions)).toBeLessThanOrEqual(200);
  });
});
