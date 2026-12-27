import { expect, test } from "@playwright/test";
import { libraryItems } from "./support/library-rules";

// NFR-PERF-14 for US-MOT-43: every motion-library item's preview runs at 50 fps or more for five
// seconds, with no long task over 50 ms, on a processor slowed four times. One item at a time, as
// items side by side would slow each other. Tagged @perf, so it runs each night and on its own with
// `pnpm exec playwright test --grep @perf nfr-perf-14`.
test.describe.configure({ mode: "default", retries: 1 });
test.use({ viewport: { width: 1280, height: 800 } });

for (const item of (await libraryItems()).filter(({ effect }) => !effect)) {
  test(`NFR-PERF-14 ${item.name} keeps 50 fps for 5 s with no long task @perf`, async ({
    page,
  }) => {
    await page.goto(item.preview);
    await expect(page.locator("main[data-ready]")).toBeVisible();
    const session = await page.context().newCDPSession(page);
    await session.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    const { fps, longest } = await page.evaluate(async () => {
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
    expect.soft(fps, "frames a second").toBeGreaterThanOrEqual(50);
    expect.soft(longest, "the longest task, in ms").toBeLessThanOrEqual(50);
  });
}
