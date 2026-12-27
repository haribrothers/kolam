import { expect, test } from "@playwright/test";
import { openBlock } from "./support/block-preview";

test.describe("US-AIC-05 Use the agent chat on a phone", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

  for (const dir of ["ltr", "rtl"] as const) {
    test(`slides the chats in over the full height and gives the focus back · ${dir}`, async ({
      page,
    }) => {
      const chat = await openBlock(page, "agent-chat-01", { width: 390, query: `?dir=${dir}` });
      const open = chat.getByRole("button", { name: "Open chats" });
      await open.tap();
      const panel = page.getByRole("dialog", { name: "Acme Assistant" });
      await expect(panel.getByRole("link", { name: "Turmeric theme ideas" })).toBeVisible();
      await expect
        .poll(async () => {
          const box = await panel.boundingBox();
          return box && Math.round(dir === "ltr" ? box.x : 390 - box.x - box.width);
        })
        .toBe(0);
      expect((await panel.boundingBox())?.height).toBe(900);
      await page.keyboard.press("Escape");
      await expect(panel).toBeHidden();
      await expect(open).toBeFocused();
    });
  }

  test("closes the panel and focuses the prompt for a new chat", async ({ page }) => {
    const chat = await openBlock(page, "agent-chat-01", { width: 390 });
    await chat.getByRole("button", { name: "Open chats" }).tap();
    const panel = page.getByRole("dialog", { name: "Acme Assistant" });
    await panel.getByRole("button", { name: "New chat" }).tap();
    await expect(panel).toBeHidden();
    await expect(chat.getByRole("textbox", { name: "Message" })).toBeFocused();
  });

  test("gives every icon button a 44 px target", async ({ page }) => {
    const chat = await openBlock(page, "agent-chat-01", { width: 390 });
    await expect(chat).toHaveAttribute("data-layout", "phone");
    for (const name of [
      "Open chats",
      "New chat",
      "Copy reply",
      "Good reply",
      "Bad reply",
      "Try again",
      "Attach files",
    ]) {
      const button = chat.getByRole("button", { name });
      await button.scrollIntoViewIfNeeded();
      const reach = await button.evaluate((el) => {
        const box = el.getBoundingClientRect();
        const x = box.x + box.width / 2;
        const y = box.y + box.height / 2;
        const hits = (dx: number, dy: number) =>
          el.contains(document.elementFromPoint(x + dx, y + dy));
        return [hits(-21, 0), hits(21, 0), hits(0, -21), hits(0, 21)];
      });
      expect(reach, name).toEqual([true, true, true, true]);
    }
  });

  test("opens the steps in place and scrolls the follow-ups in one row", async ({ page }) => {
    const chat = await openBlock(page, "agent-chat-01", { width: 390 });
    const line = chat.getByRole("button", { name: "4 steps · Done" });
    await line.tap();
    await expect(chat.getByRole("list", { name: "Steps" }).getByRole("listitem")).toHaveCount(4);
    const chips = chat.getByRole("list", { name: "Follow-ups" });
    const tops = await chips
      .getByRole("button")
      .evaluateAll((all) => all.map((chip) => Math.round(chip.getBoundingClientRect().top)));
    expect(new Set(tops).size).toBe(1);
    expect(await chips.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
  });
});
