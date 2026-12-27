import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { stagingToken } from "../playwright.config";

const groups = {
  conversation: [
    "agent-chat-01",
    "ai-chat",
    "ai-checkpoint",
    "ai-context",
    "ai-message",
    "ai-model-selector",
    "ai-prompt-input",
    "ai-suggestion",
  ],
  thinking: [
    "ai-agent-routing",
    "ai-chain-of-thought",
    "ai-plan",
    "ai-queue",
    "ai-reasoning",
    "ai-subagent",
    "ai-task",
  ],
  sources: ["ai-inline-citation", "ai-sources"],
  tools: [
    "ai-confirmation",
    "ai-file-tree",
    "ai-stack-trace",
    "ai-terminal",
    "ai-test-results",
    "ai-tool",
    "tool-run-view",
  ],
};
const aiBlocks = Object.values(groups).flat();

/** Waits for a block's own motion to settle, leaving the loops that never end. */
async function settled(page: Page) {
  await page.waitForLoadState("networkidle");
  await page.waitForFunction(() =>
    document
      .getAnimations()
      .every(
        (animation) =>
          animation.playState !== "running" ||
          animation.effect?.getComputedTiming().endTime === Number.POSITIVE_INFINITY,
      ),
  );
}

test.describe("US-AIC-29 Find the AI blocks in their own gallery category", () => {
  test("lists AI as a top-level part with its four groups and their counts", async ({ page }) => {
    await page.goto("/blocks/ai");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("AI");
    const cards = page.locator("[data-category]");
    await expect(cards).toHaveCount(4);
    await expect(cards.locator("h2")).toHaveText([
      "Conversation",
      "Thinking & steps",
      "Sources",
      "Tools & code",
    ]);
    await expect(cards).toContainText(["8 blocks", "7 blocks", "2 blocks", "7 blocks"]);
    const nav = page.getByRole("navigation").filter({ hasText: "Browse" });
    await expect(nav.getByRole("link", { name: /^AI/ })).toContainText("24");
  });

  test("heads the AI part with the four rules", async ({ page }) => {
    await page.goto("/blocks/ai");
    const rules = page.getByRole("region", { name: "What every AI block does" });
    await expect(rules.getByRole("heading", { level: 3 })).toHaveText([
      "Untrusted output",
      "Announced politely",
      "Ask before acting",
      "Status in words",
    ]);
    await expect(rules).toContainText("Deny is always one click.");
  });

  test("shows each frame's title, mono id, summary, Built from and install command", async ({
    page,
  }) => {
    await page.goto("/blocks/conversation");
    const frames = page.locator("[data-slot=block-frame]");
    await expect(frames).toHaveCount(groups.conversation.length);
    const chat = page.locator('[data-block="ai-chat"]');
    await expect(chat.getByRole("heading", { name: "Chat" })).toBeVisible();
    const id = chat.locator("code").filter({ hasText: /^ai-chat$/ });
    expect(await id.evaluate((el) => getComputedStyle(el).fontFamily)).toContain("Geist Mono");
    const about = chat.locator("[data-slot=block-built-from]");
    await expect(about.locator("p")).not.toBeEmpty();
    await expect(
      about.getByRole("list", { name: "Built from" }).getByRole("listitem"),
    ).toContainText(["ai-message", "ai-suggestion", "marker", "message-scroller", "prompt-input"]);
    await expect(chat.locator("[data-slot=install-command]")).toHaveText("npx kolamui add ai-chat");
  });

  test("calls the items a block uses Built from on its page", async ({ page }) => {
    await page.goto("/blocks/conversation/ai-message");
    const panel = page.getByRole("complementary", { name: "About this block" });
    const built = panel.getByRole("region", { name: "Built from" });
    await expect(built).toContainText("ai-reasoning");
    await expect(built).toContainText("ai-sources");
    await expect(built).toContainText("ai-inline-citation");
    await expect(built).toContainText("trace");
  });

  test("serves ai-message with the items and blocks it uses and no npm package", async ({
    request,
  }) => {
    const headers = { Authorization: `Bearer ${stagingToken}` };
    const item = await (await request.get("/r-staging/ai-message.json", { headers })).json();
    expect(item.uses).toEqual(
      expect.arrayContaining([
        "message",
        "trace",
        "ai-reasoning",
        "ai-sources",
        "ai-inline-citation",
      ]),
    );
    expect(item.packages ?? []).toEqual([]);
    const index = await (await request.get("/r-staging/index.json", { headers })).json();
    expect(
      index.items.filter((entry: { name: string }) => entry.name.startsWith("ai-")).length,
    ).toBe(22);
  });

  for (const scheme of ["light", "dark"] as const) {
    test(`every AI block has no axe violations and never scrolls sideways · ${scheme}`, async ({
      page,
    }) => {
      test.setTimeout(600_000);
      for (const block of aiBlocks) {
        for (const width of [390, 1280]) {
          for (const dir of ["ltr", "rtl"]) {
            await page.setViewportSize({ width, height: 900 });
            await page.goto(`/preview/${block}?mode=${scheme}&dir=${dir}`);
            await expect(page.locator("main[data-ready]")).toBeVisible();
            await settled(page);
            const name = `${block} · ${width} px · ${dir}`;
            expect((await new AxeBuilder({ page }).analyze()).violations, name).toEqual([]);
            expect(
              await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
              name,
            ).toBe(0);
          }
        }
      }
    });
  }

  test("stops the shimmers and slows the spinners with reduced motion, keeping the words", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/preview/ai-reasoning?state=streaming");
    await expect(page.locator("main[data-ready]")).toBeVisible();
    const shimmer = page.locator("[data-slot=text-shimmer]").first();
    await expect(shimmer).toHaveText("Thinking");
    expect(await shimmer.evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
    await page.goto("/preview/ai-plan");
    await expect(page.locator("main[data-ready]")).toBeVisible();
    const spinner = page.locator("[data-slot=ai-plan] [data-slot=spinner]").first();
    await expect(page.locator("[data-slot=ai-plan]")).toContainText("In progress");
    const duration = await spinner.evaluate((el) => {
      const turning = [el, ...el.querySelectorAll("*")].find(
        (part) => getComputedStyle(part).animationName !== "none",
      );
      return turning ? Number.parseFloat(getComputedStyle(turning).animationDuration) : 0;
    });
    // Slower than a second a turn, but still turning, so it never looks stuck.
    expect(duration).toBeGreaterThan(1);
  });
});
