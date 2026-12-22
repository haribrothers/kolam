import { expect, type Locator, test } from "@playwright/test";
import { openBlock } from "./support/block-preview";
import { speedWhilePlaying } from "./support/speed";

const viewport = (chat: Locator) => chat.locator("[data-slot=message-scroller-viewport]");
const gapBelow = (chat: Locator) =>
  viewport(chat).evaluate((el) => el.scrollHeight - el.scrollTop - el.clientHeight);

test.describe("US-AIC-02 Show streamed reasoning and tool steps in a reply", () => {
  test("follows a reply at the bottom, through its thinking, its step and its words", async ({
    page,
  }) => {
    const chat = await openBlock(page, "agent-chat-01");
    await chat.getByRole("button", { name: "Show the diff" }).click();
    await expect(chat.getByRole("button", { name: "Thinking" })).toBeVisible();
    await expect(chat.getByText("Read page.tsx")).toBeVisible();
    await expect(chat.getByText("The other two files are new.")).toBeVisible();
    await expect(chat).toHaveAttribute("data-status", "ready");
    await expect.poll(() => gapBelow(chat)).toBeLessThanOrEqual(32);
    await expect(chat.locator("[data-slot=message-scroller-announcer]")).toHaveText("Reply ready");
  });

  test("stays where a reader scrolled to, counts what is new, and goes back down", async ({
    page,
  }) => {
    const chat = await openBlock(page, "agent-chat-01", { query: "?state=long" });
    await expect(chat).toHaveAttribute("data-status", "streaming");
    await expect(chat.getByText("Page 1 has 50 customers")).toBeVisible();
    await viewport(chat).hover();
    await page.mouse.wheel(0, -1500);
    const jump = chat.getByRole("button", { name: "1 new message" });
    await expect(jump).toBeVisible();
    const top = await viewport(chat).evaluate((el) => el.scrollTop);
    await expect(chat.getByText("Page 6 has 50 customers")).toBeAttached();
    expect(Math.abs((await viewport(chat).evaluate((el) => el.scrollTop)) - top)).toBeLessThan(2);
    await jump.click();
    await expect(jump).toBeHidden();
    await expect(viewport(chat)).toBeFocused();
    await expect.poll(() => gapBelow(chat)).toBeLessThanOrEqual(32);
  });

  test("asks before a step that writes, then goes on once it is allowed", async ({ page }) => {
    const chat = await openBlock(page, "agent-chat-01");
    await chat.getByRole("button", { name: "Add a delete confirmation" }).click();
    const gate = chat.getByRole("alertdialog", { name: "Write 2 files in your project?" });
    await expect(gate).toBeVisible();
    await expect(chat.getByRole("textbox", { name: "Message" })).toBeDisabled();
    await gate.getByRole("button", { name: "Allow once" }).click();
    await expect(viewport(chat)).toBeFocused();
    await expect(chat.getByText("Wrote 2 files")).toBeVisible();
    await expect(chat).toHaveAttribute("data-status", "ready");
    await expect(gate).toBeHidden();
  });

  test("moves nothing with reduced motion: no shimmer, no late spinner", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const chat = await openBlock(page, "agent-chat-01", { query: "?state=thinking" });
    const shimmer = chat.locator("[data-slot=text-shimmer]");
    await expect(shimmer).toHaveText("Thinking");
    expect(await shimmer.evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
    await openBlock(page, "agent-chat-01", { query: "?state=running" });
    const spinner = chat.locator("[data-slot=trace-status][data-status=running] svg");
    await expect(spinner).toHaveCSS("opacity", "1");
    expect(await spinner.evaluate((el) => getComputedStyle(el).transitionProperty)).toBe("none");
  });
});

test.describe("US-AIC-02 Agent chat speed", () => {
  test.describe.configure({ retries: 0 });
  test.use({ viewport: { width: 1280, height: 800 } });

  // 500 messages with a reply coming in at about 50 tokens a second.
  test("typing and scrolling under 500 messages answer within 200 ms while a reply streams (NFR-PERF-12) @perf", async ({
    page,
  }) => {
    const chat = await openBlock(page, "agent-chat-01", { query: "?state=long" });
    expect(await chat.locator("[data-slot=message]").count()).toBeGreaterThanOrEqual(499);
    await expect(chat).toHaveAttribute("data-status", "streaming");
    await expect(chat.getByText("Page 1 has 50 customers")).toBeVisible();
    await page.evaluate(() => {
      const slow = { worst: 0 };
      (window as unknown as { slow: typeof slow }).slow = slow;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) slow.worst = Math.max(slow.worst, entry.duration);
      }).observe({ type: "event", durationThreshold: 16 } as PerformanceObserverInit);
    });
    const session = await page.context().newCDPSession(page);
    await session.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    const field = chat.getByRole("textbox", { name: "Message" });
    await field.click();
    await field.pressSequentially("Which rows were left out, and why?", { delay: 50 });
    await viewport(chat).hover();
    for (let turn = 0; turn < 10; turn++) await page.mouse.wheel(0, turn < 5 ? -600 : 600);
    await field.click();
    await field.pressSequentially(" List them.", { delay: 50 });
    await expect(field).toHaveValue("Which rows were left out, and why? List them.");
    await expect(chat).toHaveAttribute("data-status", "streaming");
    await session.send("Emulation.setCPUThrottlingRate", { rate: 1 });
    const worst = await page.evaluate(
      () => (window as unknown as { slow: { worst: number } }).slow.worst,
    );
    test.info().annotations.push({ type: "measured", description: `${Math.round(worst)} ms` });
    expect(worst, "the slowest interaction, in ms").toBeLessThanOrEqual(200);
  });

  test("streaming a reply under 500 messages, it keeps 50 fps for 5 s with no long task @perf", async ({
    page,
  }) => {
    const chat = await openBlock(page, "agent-chat-01", { query: "?state=long" });
    await expect(chat).toHaveAttribute("data-status", "streaming");
    await expect(chat.getByText("Page 1 has 50 customers")).toBeVisible();
    const speed = await speedWhilePlaying(chat, { while: "[data-status=streaming]" });
    const description = `${speed.fps.toFixed(1)} fps, ${Math.round(speed.longest)} ms, over ${Math.round(speed.measured)} ms`;
    test.info().annotations.push({ type: "measured", description });
    expect.soft(speed.fps, "frames a second").toBeGreaterThanOrEqual(50);
    expect.soft(speed.longest, "the longest task, in ms").toBeLessThanOrEqual(50);
  });
});
