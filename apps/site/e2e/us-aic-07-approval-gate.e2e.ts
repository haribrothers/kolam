import { openBlock, place } from "./support/block-preview";
import { expect, type Locator, test } from "./support/test";

const step = (view: Locator, name: string) =>
  view.getByRole("region", { name: "Steps" }).getByRole("button", { name: new RegExp(`^${name}`) });

test.describe("US-AIC-07 Approve or deny a tool call at the gate", () => {
  test("keeps the three choices in view while the changes scroll", async ({ page }) => {
    const view = await openBlock(page, "tool-run-view", { width: 1440 });
    const pane = view.getByRole("region", { name: "Edit 3 files" });
    const deny = view.getByRole("button", { name: "Deny" });
    await expect(deny).toBeInViewport({ ratio: 1 });
    await pane.evaluate((el) => el.scrollTo(0, 300));
    await expect(deny).toBeInViewport({ ratio: 1 });
  });

  test("Enter pressed on the page never allows", async ({ page }) => {
    const view = await openBlock(page, "tool-run-view", { width: 1440 });
    await expect(view.getByRole("alertdialog")).toBeVisible();
    await page.keyboard.press("Enter");
    await expect(view.getByRole("button", { name: "Allow once" })).toBeEnabled();
    await expect(step(view, "Edit 3 files")).toContainText("Needs your OK");
  });

  test("allowed once, the next write asks again", async ({ page }) => {
    const view = await openBlock(page, "tool-run-view", { width: 1440 });
    await view.getByRole("button", { name: "Allow once" }).click();
    for (const choice of ["Allow once", "Allow for this chat", "Deny"]) {
      await expect(view.getByRole("button", { name: choice })).toBeDisabled();
    }
    await expect(
      view.getByRole("alertdialog", { name: "Allow the assistant to edit 1 file?" }),
    ).toBeVisible({ timeout: 15_000 });
    // Focus never lands on a choice by itself.
    await expect(view.getByRole("alertdialog").locator(":focus")).toHaveCount(0);
  });

  test("allowed for the chat, the next write doesn't ask", async ({ page }) => {
    const view = await openBlock(page, "tool-run-view", { width: 1440 });
    await view.getByRole("button", { name: "Allow for this chat" }).click();
    await expect(step(view, "Edit 1 file")).toContainText("Allowed for this chat", {
      timeout: 15_000,
    });
    await expect(step(view, "Run the type check again")).toContainText("Done", { timeout: 15_000 });
    await expect(view.getByRole("alertdialog")).toHaveCount(0);
  });

  test("denied, the step says Denied", async ({ page }) => {
    const view = await openBlock(page, "tool-run-view", { width: 1440 });
    await view.getByRole("button", { name: "Deny" }).click();
    await expect(step(view, "Edit 3 files")).toContainText("Denied");
  });

  for (const width of [390, 280]) {
    test(`the card's choices stay inside it at ${width} px`, async ({ page }) => {
      await openBlock(page, "ai-confirmation", { width });
      const view = page.getByRole("alertdialog");
      const card = await place(view);
      for (const name of ["Allow once", "Allow for this chat", "Deny"]) {
        const button = view.getByRole("button", { name });
        expect((await place(button)).right, name).toBeLessThanOrEqual(card.right);
        expect(await button.evaluate((el) => el.scrollWidth - el.clientWidth), name).toBe(0);
      }
    });
  }

  test("on a phone each choice is a 44 px target on one row", async ({ browser }) => {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    const page = await context.newPage();
    const view = await openBlock(page, "tool-run-view", { width: 390 });
    await step(view, "Edit 3 files").click();
    const names = ["Allow once", "Allow for this chat", "Deny"];
    for (const name of names) await expect(view.getByRole("button", { name })).toBeVisible();
    // Measured in one go, since the opened step may still be moving.
    const boxes = await view.getByRole("button").evaluateAll(
      (buttons, wanted) =>
        buttons
          .filter((button) => wanted.includes(button.textContent?.trim() ?? ""))
          .map((button) => button.getBoundingClientRect())
          .map(({ y, height }) => ({ y, height })),
      names,
    );
    expect(boxes).toHaveLength(names.length);
    for (const box of boxes) expect(box.height).toBeGreaterThanOrEqual(44);
    expect(new Set(boxes.map((box) => Math.round(box.y))).size).toBe(1);
    await context.close();
  });
});
