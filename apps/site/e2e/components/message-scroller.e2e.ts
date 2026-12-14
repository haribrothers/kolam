import { expect, type Locator, type Page, test } from "@playwright/test";

const looks = [
  { name: "light", query: "mode=light" },
  { name: "dark", query: "mode=dark" },
  { name: "high contrast", query: "theme=high-contrast" },
];
const primitives = ["base-ui", "radix"];

async function open(page: Page, query = "") {
  await page.goto(`/preview/message-scroller${query ? `?${query}` : ""}`);
  await expect(page.locator("main[data-ready]")).toBeVisible();
}

/** The computed value of `property` on the element, and of the token where the element sits. */
function withToken(locator: Locator, property: "backgroundColor" | "color", token: string) {
  return locator.evaluate(
    (el, { property, token }) => {
      const probe = document.createElement("span");
      probe.style.color = `var(${token})`;
      el.appendChild(probe);
      const expected = getComputedStyle(probe).color;
      probe.remove();
      return [getComputedStyle(el)[property], expected];
    },
    { property, token },
  );
}

/** How far the view is from the bottom of the conversation, in px. */
const fromBottom = (log: Locator) =>
  log.evaluate((el) => Math.round(el.scrollHeight - el.scrollTop - el.clientHeight));
const scrollTop = (log: Locator) => log.evaluate((el) => Math.round(el.scrollTop));
const scrollTo = (log: Locator, top: number) =>
  log.evaluate((el, top) => {
    el.scrollTop = top;
  }, top);
const jump = (page: Page) => page.locator("main [data-scroller-jump]");

test.describe("US-CMP-48 Message scroller", () => {
  for (const look of looks) {
    test(`follows a streaming reply at the newest message and says when it is ready in ${look.name}`, async ({
      page,
    }) => {
      await open(page, look.query);
      const log = page.getByRole("log", { name: "Conversation" });
      await expect(log).toHaveAttribute("aria-live", "off");
      expect(await fromBottom(log)).toBeLessThanOrEqual(32);
      await page.getByRole("button", { name: "Ask for a draft reply" }).click();
      const reply = log.locator("[data-slot=message][data-streaming]");
      await expect(reply).toHaveCount(1);
      const announcer = page.locator("[data-slot=message-scroller-announcer]");
      // While it streams the view keeps up, the jump button stays away and nothing is announced.
      for (let i = 0; i < 5; i++) {
        await page.waitForTimeout(150);
        expect(await fromBottom(log)).toBeLessThanOrEqual(32);
        await expect(jump(page)).toHaveCount(0);
        await expect(announcer).toHaveText("");
      }
      await expect(reply).toHaveCount(0, { timeout: 15_000 });
      await expect(announcer).toHaveText("Reply ready");
      await expect(announcer).toHaveAttribute("aria-live", "polite");
      expect(await fromBottom(log)).toBeLessThanOrEqual(32);
    });

    test(`stays put when scrolled up and shows a 32 px jump pill 12 px above the bottom in ${look.name}`, async ({
      page,
    }) => {
      await open(page, `example=history&${look.query}`);
      const log = page.getByRole("log", { name: "Team chat" });
      await scrollTo(log, 200);
      await expect(jump(page)).toBeVisible();
      await expect(jump(page)).toHaveText("Jump to latest");
      const add = page.getByRole("button", { name: "Add a message" });
      await add.click();
      await add.click();
      const button = page.getByRole("button", { name: "2 new messages" });
      await expect(button).toBeVisible();
      expect(await scrollTop(log)).toBe(200);
      await expect(button.locator("svg")).toBeVisible();

      const pill = (await button.boundingBox()) as {
        x: number;
        y: number;
        width: number;
        height: number;
      };
      const frame = (await page.locator("main [data-slot=message-scroller]").boundingBox()) as {
        x: number;
        y: number;
        width: number;
        height: number;
      };
      expect(pill.height).toBe(32);
      expect(Math.round(frame.y + frame.height - (pill.y + pill.height))).toBe(12);
      expect(Math.abs(pill.x + pill.width / 2 - (frame.x + frame.width / 2))).toBeLessThanOrEqual(
        1,
      );
      // A pill: corners at least half its height.
      expect(
        await button.evaluate((el) => Number.parseFloat(getComputedStyle(el).borderTopLeftRadius)),
      ).toBeGreaterThanOrEqual(16);
      const [shown, token] = await withToken(button, "backgroundColor", "--popover");
      expect(shown).toBe(token);
      expect(await button.evaluate((el) => getComputedStyle(el).boxShadow)).not.toBe("none");

      // The edge with more content below fades.
      await expect(log).toHaveAttribute("data-fade-bottom", "");
      expect(await log.evaluate((el) => getComputedStyle(el).maskImage)).not.toBe("none");
    });
  }

  for (const primitive of primitives) {
    test(`jumps to the newest message with the button or End, and hides the button (${primitive})`, async ({
      page,
    }) => {
      await open(page, `example=history&primitives=${primitive}`);
      const log = page.getByRole("log", { name: "Team chat" });
      await scrollTo(log, 200);
      await page.getByRole("button", { name: "Add a message" }).click();
      await page.getByRole("button", { name: "1 new message" }).click();
      expect(await fromBottom(log)).toBeLessThanOrEqual(1);
      await expect(jump(page)).toHaveCount(0);
      await expect(log).toBeFocused();

      await scrollTo(log, 200);
      await expect(jump(page)).toBeVisible();
      await log.focus();
      await page.keyboard.press("End");
      expect(await fromBottom(log)).toBeLessThanOrEqual(1);
      await expect(jump(page)).toHaveCount(0);
    });

    test(`scrolls one page with Page Up and Page Down from the focused viewport (${primitive})`, async ({
      page,
    }) => {
      await open(page, `example=history&primitives=${primitive}`);
      const log = page.getByRole("log", { name: "Team chat" });
      await expect(log).toHaveAttribute("tabindex", "0");
      await page.keyboard.press("Tab");
      await expect(log).toBeFocused();
      expect(await log.evaluate((el) => getComputedStyle(el).boxShadow)).toMatch(/inset/);
      const page1 = await log.evaluate((el) => el.clientHeight);
      const start = await scrollTop(log);
      await page.keyboard.press("PageUp");
      await expect.poll(() => scrollTop(log)).toBe(start - page1);
      await page.keyboard.press("PageDown");
      await expect.poll(() => scrollTop(log)).toBe(start);
    });
  }

  test("loads older messages at the top and keeps the message being read in place", async ({
    page,
  }) => {
    await open(page, "example=history");
    const log = page.getByRole("log", { name: "Team chat" });
    const messages = log.locator("[data-slot=message]");
    await expect(messages).toHaveCount(8);
    // The reader scrolls to the top, which asks for older messages.
    await scrollTo(log, 40);
    await scrollTo(log, 0);
    const loader = log.locator("[data-slot=message-scroller-loader]");
    await expect(loader).toHaveText("Loading earlier messages");
    // The message at the top of the view now, followed by element even as others arrive above it.
    await messages.first().evaluate((el) => el.setAttribute("data-reading", ""));
    const first = log.locator("[data-reading]");
    const where = () =>
      first.evaluate((el) => {
        const view = el.closest("[role=log]") as HTMLElement;
        return Math.round(el.getBoundingClientRect().top - view.getBoundingClientRect().top);
      });
    const before = await where();
    await expect(messages).toHaveCount(14, { timeout: 5_000 });
    await expect(loader).toHaveCount(0);
    expect(Math.abs((await where()) - before)).toBeLessThanOrEqual(1);
    expect(await scrollTop(log)).toBeGreaterThan(100);
    // The top edge has more content past it now, so it fades.
    await expect(log).toHaveAttribute("data-fade-top", "");
  });

  test("keeps the reader's place even at the bottom with followNewest off, and counts arrivals", async ({
    page,
  }) => {
    await open(page, "example=history");
    const log = page.getByRole("log", { name: "Team chat" });
    expect(await fromBottom(log)).toBeLessThanOrEqual(1);
    await page.getByRole("switch", { name: "Follow new messages" }).click();
    const top = await scrollTop(log);
    await page.getByRole("button", { name: "Add a message" }).click();
    await page.getByRole("button", { name: "Add a message" }).click();
    await expect(page.getByRole("button", { name: "2 new messages" })).toBeVisible();
    expect(await scrollTop(log)).toBe(top);
    expect(await fromBottom(log)).toBeGreaterThan(32);
  });

  test("follows new messages at the bottom when followNewest is on", async ({ page }) => {
    await open(page, "example=history");
    const log = page.getByRole("log", { name: "Team chat" });
    await page.getByRole("button", { name: "Add a message" }).click();
    await expect(log.locator("[data-slot=message]")).toHaveCount(9);
    expect(await fromBottom(log)).toBeLessThanOrEqual(1);
    await expect(jump(page)).toHaveCount(0);
  });

  for (const look of looks) {
    test(`shows every state on the sheet in ${look.name}`, async ({ page }) => {
      await open(page, `view=states&${look.query}`);
      const empty = page.getByRole("log", { name: "Empty" });
      await expect(empty).toContainText("No messages yet");
      await expect(empty).toContainText(
        "Ask a question to start. The conversation is saved for 30 days.",
      );
      await expect(
        page
          .getByRole("log", { name: "Loading older" })
          .locator("[data-slot=message-scroller-loader]"),
      ).toHaveText("Loading earlier messages");
      await expect(
        page.locator("main").getByRole("button", { name: "2 new messages" }),
      ).toBeVisible();
      const following = page.getByRole("log", { name: "Following" });
      expect(await fromBottom(following)).toBeLessThanOrEqual(1);
    });
  }

  test("keeps the jump pill centred right to left", async ({ page }) => {
    await open(page, "view=states");
    await page.evaluate(() => document.documentElement.setAttribute("dir", "rtl"));
    const button = page.locator("main").getByRole("button", { name: "2 new messages" });
    await expect(button).toBeVisible();
    const pill = (await button.boundingBox()) as { x: number; width: number };
    const frame = (await page.getByRole("log", { name: "Scrolled up" }).boundingBox()) as {
      x: number;
      width: number;
    };
    expect(Math.abs(pill.x + pill.width / 2 - (frame.x + frame.width / 2))).toBeLessThanOrEqual(1);
  });
});
