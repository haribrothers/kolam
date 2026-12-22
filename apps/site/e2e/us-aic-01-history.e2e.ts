import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { openBlock } from "./support/block-preview";

/** Waits for entrances to finish, leaving the loops that never end. */
const settled = (page: Page) =>
  page.waitForFunction(() =>
    document
      .getAnimations()
      .every(
        (animation) =>
          animation.playState !== "running" ||
          animation.effect?.getComputedTiming().endTime === Number.POSITIVE_INFINITY,
      ),
  );

test.describe("US-AIC-01 Lay out an agent chat with history", () => {
  test("lays the chats out 248 px wide beside a 720 px conversation in the middle", async ({
    page,
  }) => {
    const chat = await openBlock(page, "agent-chat-01", { width: 1440 });
    const list = await chat.getByRole("navigation", { name: "Chats" }).boundingBox();
    expect(list?.width).toBe(248);
    const column = await chat.locator("[data-slot=ai-chat-column]").boundingBox();
    const view = await chat.locator("[data-slot=ai-chat]").boundingBox();
    if (!column || !view) throw new Error("The conversation isn't on the page.");
    expect(column.width).toBe(720);
    const middle = column.x + column.width / 2;
    // The thread's scrollbar can take a few px from one side.
    expect(Math.abs(middle - (view.x + view.width / 2))).toBeLessThanOrEqual(8);
  });

  test("goes to the search with the platform's K shortcut from the prompt", async ({ page }) => {
    const chat = await openBlock(page, "agent-chat-01");
    await chat.getByRole("textbox", { name: "Message" }).click();
    // The test browser says it runs on Windows, wherever it runs.
    await page.keyboard.press("Control+k");
    await expect(chat.getByRole("searchbox", { name: "Search chats" })).toBeFocused();
    await page.keyboard.type("theme");
    await expect(chat.getByRole("navigation", { name: "Chats" }).getByRole("link")).toHaveText([
      "Turmeric theme ideas",
    ]);
  });

  test("starts a new chat with the prompt ready for typing", async ({ page }) => {
    const chat = await openBlock(page, "agent-chat-01", { query: "?state=approval" });
    await chat.getByRole("button", { name: "New chat" }).click();
    await expect(chat.getByText("What should we build?")).toBeVisible();
    await expect(chat.getByRole("textbox", { name: "Message" })).toBeFocused();
  });

  test("opens the run view of the last reply in its own page", async ({ page, context }) => {
    const chat = await openBlock(page, "agent-chat-01");
    const opened = context.waitForEvent("page");
    await chat.getByRole("button", { name: "View run details" }).click();
    expect((await opened).url()).toContain("/preview/tool-run-view?run=run-customers");
    await expect(chat.getByRole("heading", { level: 1 })).toHaveText("Build a customers page");
  });

  for (const query of [
    "?",
    "?mode=dark",
    "?theme=high-contrast",
    "?theme=high-contrast&mode=dark",
    "?dir=rtl",
    "?state=approval",
    "?state=failed",
    "?state=error",
    "?state=empty",
    "?state=loading",
    "?state=nochats",
  ]) {
    for (const width of [390, 1280]) {
      test(`has no axe violations and never scrolls sideways · ${query} · ${width} px`, async ({
        page,
      }) => {
        const chat = await openBlock(page, "agent-chat-01", { width, query });
        await expect(chat).toHaveAttribute("data-layout", width < 768 ? "phone" : "wide");
        await settled(page);
        expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
        ).toBe(0);
      });
    }
  }
});
