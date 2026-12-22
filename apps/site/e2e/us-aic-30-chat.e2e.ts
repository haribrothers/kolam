import { expect, test } from "@playwright/test";
import { openBlock } from "./support/block-preview";
import { speedWhilePlaying } from "./support/speed";

/**
 * Records what the page's polite live regions say, in order: a region's text counts each time it
 * changes to something new, as a screen reader would hear it.
 */
async function recordAnnouncements(page: import("@playwright/test").Page) {
  await page.evaluate(() => {
    const said: string[] = [];
    const last = new WeakMap<Element, string>();
    (window as unknown as { said: string[] }).said = said;
    const check = () => {
      for (const region of document.querySelectorAll('[role="status"], [aria-live="polite"]')) {
        const text = region.textContent?.trim() ?? "";
        if (text !== (last.get(region) ?? "")) {
          last.set(region, text);
          if (text) said.push(text);
        }
      }
    };
    check();
    new MutationObserver(check).observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });
  });
}

test.describe("US-AIC-30 Lay out a whole chat and one assistant turn", () => {
  test("shows the whole conversation, with the chips lined up with the reply text", async ({
    page,
  }) => {
    const chat = await openBlock(page, "ai-chat");
    await expect(chat.getByRole("heading", { name: "Plan the Team pricing page" })).toBeVisible();
    await expect(chat.getByRole("separator", { name: "Today" })).toBeVisible();
    await expect(chat.getByRole("button", { name: "Source 1" })).toBeVisible();
    await expect(chat.getByPlaceholder("Ask a follow-up")).toBeVisible();
    const column = await chat.locator("[data-slot=ai-chat-column]").first().boundingBox();
    expect(column?.width ?? 0).toBeLessThanOrEqual(760);
    const chip = await chat.getByRole("button", { name: "Draft the hero copy" }).boundingBox();
    const text = await chat
      .locator("[data-slot=message][data-role=assistant] [data-slot=model-text]")
      .first()
      .boundingBox();
    expect(Math.abs((chip?.x ?? 0) - (text?.x ?? 0))).toBeLessThanOrEqual(2);
  });

  test("follows a streaming reply and announces it once, when it is ready", async ({ page }) => {
    const chat = await openBlock(page, "ai-chat");
    await recordAnnouncements(page);
    await chat.getByRole("button", { name: "Draft the hero copy" }).click();
    const scroller = chat.locator("[data-slot=message-scroller-viewport]");
    await expect(chat.getByText("Pay for the people who use it.")).toBeVisible();
    // At the end while it streams: the reader is kept at the newest words.
    const gap = await scroller.evaluate((el) => el.scrollHeight - el.scrollTop - el.clientHeight);
    expect(gap).toBeLessThan(48);
    await expect(chat.getByText(/Billed yearly, it's \$9\.60 a seat\./)).toBeVisible();
    await expect(chat.getByRole("button", { name: "Copy reply" }).last()).toBeVisible();
    const said = await page.evaluate(() => (window as unknown as { said: string[] }).said);
    expect(said.some((text) => text.includes("Pay for the people"))).toBe(false);
    expect(said.filter((text) => /Reply ready/.test(text))).toHaveLength(1);
  });

  test("shows the empty state with its own suggestions", async ({ page }) => {
    const chat = await openBlock(page, "ai-chat", { query: "?state=empty" });
    await expect(chat.getByRole("heading", { name: "What are we working on?" })).toBeVisible();
    await expect(chat.getByRole("button", { name: /Write a release note/ })).toBeVisible();
  });

  test("shows an error under the reply with a way to try again", async ({ page }) => {
    const chat = await openBlock(page, "ai-chat", { query: "?state=error" });
    await expect(chat.getByRole("button", { name: "Try again" }).last()).toBeVisible();
  });
});

test.describe("US-AIC-30 Chat speed", () => {
  test.describe.configure({ retries: 0 });
  test.use({ viewport: { width: 1280, height: 800 } });

  // The reply streams under 200 messages. The thread's first draw isn't counted: the window starts
  // once the words are coming, and a suggestion asks again each time a reply has finished.
  test("streaming a reply under 200 messages, it keeps 50 fps for 5 s with no long task @perf", async ({
    page,
  }) => {
    const chat = await openBlock(page, "ai-chat", { query: "?state=long" });
    expect(await chat.locator("[data-slot=message]").count()).toBeGreaterThanOrEqual(200);
    await expect(chat).toHaveAttribute("data-status", "streaming");
    await expect(chat.getByText("Pay for the people who use it.")).toBeVisible();
    const speed = await speedWhilePlaying(chat, {
      while: "[data-status=streaming]",
      again: '[data-slot="ai-suggestion"] button',
    });
    const description = `${speed.fps.toFixed(1)} fps, ${Math.round(speed.longest)} ms, over ${Math.round(speed.measured)} ms`;
    test.info().annotations.push({ type: "measured", description });
    expect.soft(speed.fps, "frames a second").toBeGreaterThanOrEqual(50);
    expect.soft(speed.longest, "the longest task, in ms").toBeLessThanOrEqual(50);
  });
});
