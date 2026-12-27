import { expect, test } from "@playwright/test";
import { openBlock } from "./support/block-preview";

test.describe("US-AIC-03 Send messages with context, tools and a model picker", () => {
  test("grows with its text to 8 lines, then scrolls", async ({ page }) => {
    const chat = await openBlock(page, "agent-chat-01");
    const field = chat.getByRole("textbox", { name: "Message" });
    const height = async () => (await field.boundingBox())?.height ?? 0;
    const one = await height();
    await field.fill("One\nTwo");
    await expect.poll(height).toBeGreaterThan(one);
    await field.fill(Array.from({ length: 8 }, (_, at) => `Line ${at}`).join("\n"));
    const eight = await height();
    await field.fill(Array.from({ length: 20 }, (_, at) => `Line ${at}`).join("\n"));
    expect(Math.abs((await height()) - eight)).toBeLessThanOrEqual(1);
    expect(await field.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true);
  });

  for (const mode of ["light", "dark"] as const) {
    test(`tints a tool that is on and gives it the accent edge · ${mode}`, async ({ page }) => {
      const chat = await openBlock(page, "agent-chat-01", { query: `?mode=${mode}` });
      const web = chat.getByRole("button", { name: "Web" });
      await web.click();
      await expect(web).toHaveAttribute("aria-pressed", "true");
      const token = (name: string) =>
        chat.evaluate((el, wanted) => {
          const probe = document.createElement("i");
          probe.style.color = `var(${wanted})`;
          el.append(probe);
          const colour = getComputedStyle(probe).color;
          probe.remove();
          return colour;
        }, name);
      await expect(web).toHaveCSS("border-top-color", await token("--accent"));
      await expect(web).toHaveCSS("background-color", await token("--accent-subtle"));
    });
  }

  for (const dir of ["ltr", "rtl"] as const) {
    test(`keeps the command list inside the window · ${dir}`, async ({ page }) => {
      const chat = await openBlock(page, "agent-chat-01", { query: `?dir=${dir}` });
      const field = chat.getByRole("textbox", { name: "Message" });
      await field.click();
      await page.keyboard.type("/");
      const list = chat.getByRole("listbox", { name: "Commands" });
      await expect(list.getByRole("option")).toHaveCount(4);
      const box = await list.boundingBox();
      if (!box) throw new Error("The list isn't on the page.");
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.y + box.height).toBeLessThanOrEqual(900);
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(1280);
      await page.keyboard.press("Enter");
      await expect(field).toHaveValue("/review ");
    });
  }
});
