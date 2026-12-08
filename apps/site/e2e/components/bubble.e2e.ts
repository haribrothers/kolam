import { expect, type Locator, type Page, test } from "@playwright/test";

const looks = [
  { name: "light", query: "mode=light" },
  { name: "dark", query: "mode=dark" },
  { name: "high contrast", query: "theme=high-contrast" },
];
const primitives = ["base-ui", "radix"];

async function open(page: Page, query = "") {
  await page.goto(`/preview/bubble${query ? `?${query}` : ""}`);
  await expect(page.locator("main[data-ready]")).toBeVisible();
}

/** The computed value of `property` on the element, and of the token where the element sits. */
function withToken(
  locator: Locator,
  property: "backgroundColor" | "color" | "borderTopColor",
  token: string,
) {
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

const content = (page: Page, text: string) =>
  page.locator("[data-slot=bubble-content]", { hasText: text });

const corners = (locator: Locator) =>
  locator.evaluate((el) => {
    const style = getComputedStyle(el);
    return {
      topLeft: style.borderTopLeftRadius,
      topRight: style.borderTopRightRadius,
      bottomLeft: style.borderBottomLeftRadius,
      bottomRight: style.borderBottomRightRadius,
    };
  });

test.describe("US-CMP-46 Bubble", () => {
  for (const look of looks) {
    test(`draws the four variants from their tokens in ${look.name}`, async ({ page }) => {
      await open(page, `view=states&${look.query}`);
      const received = content(page, "Can you send the slides before the call?");
      let [shown, token] = await withToken(received, "backgroundColor", "--muted");
      expect(shown).toBe(token);

      const sent = content(page, "Sent. They're in the shared folder.");
      [shown, token] = await withToken(sent, "backgroundColor", "--primary");
      expect(shown).toBe(token);
      [shown, token] = await withToken(sent, "color", "--primary-foreground");
      expect(shown).toBe(token);

      const outline = content(page, "Reminder: the review is at 15:00.");
      [shown, token] = await withToken(outline, "backgroundColor", "--surface");
      expect(shown).toBe(token);
      [shown, token] = await withToken(outline, "borderTopColor", "--border");
      expect(shown).toBe(token);
      expect(await outline.evaluate((el) => getComputedStyle(el).borderTopWidth)).toBe("1px");

      const ghost = content(page, "Plain text, no surface.");
      expect(await ghost.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(
        "rgba(0, 0, 0, 0)",
      );
      expect(await ghost.evaluate((el) => getComputedStyle(el).paddingLeft)).toBe("0px");
    });
  }

  test("has 9 × 13 px padding and 14 px text", async ({ page }) => {
    await open(page);
    const received = content(page, "Can you send the slides before the call?");
    const style = await received.evaluate((el) => {
      const computed = getComputedStyle(el);
      return [computed.paddingTop, computed.paddingLeft, computed.fontSize];
    });
    expect(style).toEqual(["9px", "13px", "14px"]);
  });

  test("sits at the end with a 4 px bottom end corner: right in LTR, left in RTL", async ({
    page,
  }) => {
    await open(page);
    const sent = content(page, "Sent. They're in the shared folder.");
    const thread = page.locator("main [data-slot=bubble]").first().locator("..");
    let box = (await sent.boundingBox()) as { x: number; width: number };
    let frame = (await thread.boundingBox()) as { x: number; width: number };
    expect(Math.round(box.x + box.width)).toBe(Math.round(frame.x + frame.width));
    expect(await corners(sent)).toEqual({
      topLeft: "16px",
      topRight: "16px",
      bottomLeft: "16px",
      bottomRight: "4px",
    });

    await page.evaluate(() => document.documentElement.setAttribute("dir", "rtl"));
    box = (await sent.boundingBox()) as { x: number; width: number };
    frame = (await thread.boundingBox()) as { x: number; width: number };
    expect(Math.round(box.x)).toBe(Math.round(frame.x));
    expect(await corners(sent)).toEqual({
      topLeft: "16px",
      topRight: "16px",
      bottomLeft: "4px",
      bottomRight: "16px",
    });
  });

  test("groups a run 2 px apart with 4 px corners on the grouped side and one name and avatar", async ({
    page,
  }) => {
    await open(page);
    const run = page.getByTestId("bubble-run");
    const bubbles = run.locator("[data-slot=bubble-content]");
    await expect(bubbles).toHaveText(["Morning", "The build passed overnight", "Shall I ship it?"]);
    const gaps = await bubbles.evaluateAll((els) =>
      els.slice(1).map((el, index) => {
        const above = (els[index] as Element).getBoundingClientRect();
        return el.getBoundingClientRect().top - above.bottom;
      }),
    );
    expect(gaps).toEqual([2, 2]);
    expect(await corners(bubbles.nth(0))).toEqual({
      topLeft: "16px",
      topRight: "16px",
      bottomLeft: "4px",
      bottomRight: "16px",
    });
    for (const index of [1, 2]) {
      expect(await corners(bubbles.nth(index))).toEqual({
        topLeft: "4px",
        topRight: "16px",
        bottomLeft: "4px",
        bottomRight: "16px",
      });
    }
    await expect(run.locator("[data-slot=avatar]")).toHaveCount(1);
    await expect(run.getByText("Asha Kumar")).toHaveCount(1);
  });

  for (const primitive of primitives) {
    test(`reactions are toggle buttons that switch with Enter and Space (${primitive})`, async ({
      page,
    }) => {
      await open(page, `example=reactions&primitives=${primitive}`);
      const like = page.getByRole("button", { name: "Like, 3 people" });
      const love = page.getByRole("button", { name: "Love, 1 person" });
      await expect(like).toHaveAttribute("aria-pressed", "true");
      await expect(love).toHaveAttribute("aria-pressed", "false");
      expect((await like.boundingBox())?.height).toBe(24);

      let [shown, token] = await withToken(like, "backgroundColor", "--accent-subtle");
      expect(shown).toBe(token);
      [shown, token] = await withToken(like, "borderTopColor", "--accent");
      expect(shown).toBe(token);
      [shown, token] = await withToken(love, "backgroundColor", "--surface");
      expect(shown).toBe(token);
      [shown, token] = await withToken(love, "borderTopColor", "--border");
      expect(shown).toBe(token);

      await page.keyboard.press("Tab");
      await expect(like).toBeFocused();
      expect(await like.evaluate((el) => getComputedStyle(el).boxShadow)).toMatch(
        /0px 0px 0px 2px.*0px 0px 0px 4px/,
      );
      await page.keyboard.press("Enter");
      await expect(page.getByRole("button", { name: "Like, 2 people" })).toHaveAttribute(
        "aria-pressed",
        "false",
      );
      await page.keyboard.press("Tab");
      await page.keyboard.press("Space");
      await expect(page.getByRole("button", { name: "Love, 2 people" })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
    });
  }

  test("folds long text after collapseAfter lines and opens it with Show more", async ({
    page,
  }) => {
    await open(page, "example=long-text");
    const text = page.locator("[data-slot=bubble-text]");
    const lines = () =>
      text.evaluate((el) =>
        Math.round(el.clientHeight / Number.parseFloat(getComputedStyle(el).lineHeight)),
      );
    const more = page.getByRole("button", { name: "Show more" });
    await expect(more).toHaveAttribute("aria-expanded", "false");
    expect(await lines()).toBe(4);
    await more.click();
    await expect(page.getByRole("button", { name: "Show less" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    expect(await lines()).toBeGreaterThan(4);
  });

  test("never folds without collapseAfter and is never wider than 80% of the thread", async ({
    page,
  }) => {
    await open(page, "example=long-text");
    const bubble = page.locator("main [data-slot=bubble]");
    const share = await bubble.evaluate(
      (el) =>
        el.getBoundingClientRect().width /
        (el.parentElement as HTMLElement).getBoundingClientRect().width,
    );
    expect(share).toBeGreaterThan(0.5);
    expect(share).toBeLessThanOrEqual(0.801);

    await open(page);
    await expect(page.getByRole("button", { name: "Show more" })).toHaveCount(0);
  });
});
