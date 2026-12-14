import { expect, type Locator, type Page, test } from "@playwright/test";

const looks = [
  { name: "light", query: "mode=light" },
  { name: "dark", query: "mode=dark" },
  { name: "high contrast", query: "theme=high-contrast" },
];
const primitives = ["base-ui", "radix"];

async function open(page: Page, query = "") {
  await page.goto(`/preview/message${query ? `?${query}` : ""}`);
  await expect(page.locator("main[data-ready]")).toBeVisible();
}

/** The computed colour of the element, and of the token where the element sits. */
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

const opacity = (locator: Locator) => locator.evaluate((el) => getComputedStyle(el).opacity);
const assistant = (page: Page) => page.locator("main [data-slot=message][data-role=assistant]");
const user = (page: Page) => page.locator("main [data-slot=message][data-role=user]");
/** The content once the Markdown parser has loaded and rendered it. */
const markdown = (message: Locator) =>
  message.locator("[data-slot=message-content][data-markdown]");

test.describe("US-CMP-45 Message", () => {
  for (const look of looks) {
    test(`shows the avatar, name, time and flat content of an assistant turn in ${look.name}`, async ({
      page,
    }) => {
      await open(page, look.query);
      const message = assistant(page);
      await expect(message.locator("[data-slot=avatar]")).toBeVisible();
      const name = message.locator("[data-slot=message-name]");
      await expect(name).toHaveText("Acme Assistant");
      const time = message.locator("[data-slot=message-time]");
      await expect(time).toHaveText("10:42");
      let [shown, token] = await withToken(name, "color", "--foreground");
      expect(shown).toBe(token);
      [shown, token] = await withToken(time, "color", "--muted-foreground");
      expect(shown).toBe(token);

      const content = markdown(message);
      await expect(content).toContainText("Your plan includes 10 seats.");
      // Flat on the thread: no surface of its own.
      expect(await content.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(
        "rgba(0, 0, 0, 0)",
      );
      expect(await message.evaluate((el) => getComputedStyle(el).maxWidth)).toBe("720px");

      // The user's words sit in a bubble on --muted, with no avatar.
      const bubble = user(page).locator("[data-slot=bubble-content]");
      [shown, token] = await withToken(bubble, "backgroundColor", "--muted");
      expect(shown).toBe(token);
      await expect(user(page).locator("[data-slot=avatar]")).toHaveCount(0);
    });
  }

  test("puts the user's bubble at the end with a 4 px bottom end corner: right in LTR, left in RTL", async ({
    page,
  }) => {
    await open(page);
    const bubble = user(page).locator("[data-slot=bubble-content]");
    await expect(bubble).toHaveText("How many seats are left on our Team plan?");
    const edges = async () => {
      const box = (await bubble.boundingBox()) as { x: number; width: number };
      const frame = (await user(page).boundingBox()) as { x: number; width: number };
      return {
        start: Math.round(box.x - frame.x),
        end: Math.round(frame.x + frame.width - box.x - box.width),
      };
    };
    const corner = (side: "Left" | "Right") =>
      bubble.evaluate(
        (el, side) => getComputedStyle(el)[`borderBottom${side}Radius` as "borderBottomLeftRadius"],
        side,
      );
    expect((await edges()).end).toBe(0);
    expect((await edges()).start).toBeGreaterThan(0);
    expect(await corner("Right")).toBe("4px");
    expect(await corner("Left")).toBe("16px");

    await page.evaluate(() => document.documentElement.setAttribute("dir", "rtl"));
    expect((await edges()).start).toBe(0);
    expect((await edges()).end).toBeGreaterThan(0);
    expect(await corner("Left")).toBe("4px");
    expect(await corner("Right")).toBe("16px");
  });

  for (const primitive of primitives) {
    test(`shows the actions on hover and names each with a tooltip (${primitive})`, async ({
      page,
    }) => {
      await open(page, `primitives=${primitive}`);
      const message = assistant(page);
      const actions = message.locator("[data-slot=message-actions]");
      await expect(actions.getByRole("button")).toHaveCount(3);
      expect(await opacity(actions)).toBe("0");
      await message.hover();
      await expect.poll(() => opacity(actions)).toBe("1");
      for (const name of ["Copy reply", "Try again", "Good reply"]) {
        await expect(actions.getByRole("button", { name })).toBeVisible();
      }
      // 28 px ghost icon buttons.
      const retry = actions.getByRole("button", { name: "Try again" });
      const box = (await retry.boundingBox()) as { width: number; height: number };
      expect([box.width, box.height]).toEqual([28, 28]);
      expect(await retry.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(
        "rgba(0, 0, 0, 0)",
      );
      await retry.hover();
      await expect(page.locator("[data-slot=tooltip]")).toHaveText("Try again");
      await retry.click();
      await expect(page.getByText("Asked again")).toBeVisible();

      // "Good reply" is a toggle.
      const good = actions.getByRole("button", { name: "Good reply" });
      await expect(good).toHaveAttribute("aria-pressed", "false");
      await good.click();
      await expect(good).toHaveAttribute("aria-pressed", "true");
      await expect(page.getByText("Marked as a good reply")).toBeVisible();
    });

    test(`Tab skips the message and lands on its first action, which shows (${primitive})`, async ({
      page,
    }) => {
      await open(page, `example=conversation&primitives=${primitive}`);
      const mine = user(page);
      const actions = mine.locator("[data-slot=message-actions]");
      expect(await opacity(actions)).toBe("0");
      await page.keyboard.press("Tab");
      const edit = mine.getByRole("button", { name: "Edit message" });
      await expect(edit).toBeFocused();
      await expect.poll(() => opacity(actions)).toBe("1");
      await expect(mine).not.toHaveAttribute("tabindex");
      expect(await edit.evaluate((el) => getComputedStyle(el).boxShadow)).toMatch(
        /0px 0px 0px 2px.*0px 0px 0px 4px/,
      );
      await page.keyboard.press("Tab");
      await expect(mine.getByRole("button", { name: "Copy message" })).toBeFocused();
      await page.keyboard.press("Tab");
      const reply = assistant(page).first();
      await expect(reply.getByRole("button", { name: "Copy reply" })).toBeFocused();
      await expect.poll(() => opacity(reply.locator("[data-slot=message-actions]"))).toBe("1");
      // The message it left hides its actions again.
      await expect.poll(() => opacity(actions)).toBe("0");
    });
  }

  test("copies the Markdown source", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await open(page);
    const message = assistant(page);
    await message.hover();
    await message.getByRole("button", { name: "Copy reply" }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      "Your plan includes **10 seats**. You use 8, so you can invite 2 more people before the next bill on 1 January.",
    );
  });

  test("a blinking caret follows the last word while streaming, and the actions wait", async ({
    page,
  }) => {
    await open(page, "example=streaming");
    const message = assistant(page);
    await expect(message).toHaveAttribute("data-streaming", "");
    const caret = message.locator("[data-slot=message-caret]");
    await expect(caret).toHaveCount(1);
    await expect(message.locator("[data-slot=message-actions]")).toHaveCount(0);
    // The caret is drawn again as each word arrives, and one read as it is replaced has no styles
    // or place, so read until the values settle.
    await expect
      .poll(() => caret.evaluate((el) => getComputedStyle(el).animationName))
      .toBe("kolam-caret");
    // The caret sits at the end of the text that has arrived: nothing but white space follows it.
    await expect
      .poll(() =>
        caret.evaluate((el) => {
          const content = el.closest("[data-slot=message-content]");
          if (!content) return false;
          const after = document.createRange();
          after.setStartAfter(el);
          after.setEnd(content, content.childNodes.length);
          return after.toString().trim() === "";
        }),
      )
      .toBe(true);

    // When the reply ends the caret goes and the actions arrive.
    await expect(message).not.toHaveAttribute("data-streaming", "", { timeout: 15_000 });
    await expect(caret).toHaveCount(0);
    await expect(message.locator("[data-slot=message-actions]").getByRole("button")).toHaveCount(2);
  });

  test("the caret does not blink with reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page, "view=states");
    const caret = page.locator("main [data-slot=message-caret]");
    await expect(caret).toHaveCount(1);
    // The caret can be drawn again just after the page loads, and one read as it is replaced has
    // no styles, so read both values together until they settle.
    await expect
      .poll(() =>
        caret.evaluate((el) => {
          const style = getComputedStyle(el);
          return `${style.animationName} ${style.opacity}`;
        }),
      )
      .toBe("none 1");
  });

  for (const look of looks) {
    test(`shows an error with an alert icon in the danger colour and Try again in ${look.name}`, async ({
      page,
    }) => {
      await open(page, `example=conversation&${look.query}`);
      const alert = page.locator("main").getByRole("alert");
      await expect(alert).toHaveText("Couldn't finish this reply. The connection dropped.");
      const [shown, token] = await withToken(alert.locator("svg"), "color", "--danger-text");
      expect(shown).toBe(token);
      const failed = assistant(page).filter({ has: page.getByRole("alert") });
      await expect(failed.locator("[data-slot=message-actions]")).toHaveCount(0);
      await failed.getByRole("button", { name: "Try again" }).click();
      await expect(page.getByText("Asked again")).toBeVisible();
    });
  }

  test("treats the content as untrusted: no raw HTML, no unsafe links, no remote image", async ({
    page,
  }) => {
    const requests: string[] = [];
    page.on("request", (request) => requests.push(request.url()));
    const dialogs: string[] = [];
    page.on("dialog", (dialog) => {
      dialogs.push(dialog.message());
      void dialog.dismiss();
    });
    await open(page, "example=markdown");
    const content = markdown(assistant(page));
    await expect(content).toBeVisible();

    // Raw HTML shows as the text that was written, and no element comes from it.
    await expect(content).toContainText("<img src=x onerror=alert(1)>");
    await expect(content.locator("img")).toHaveCount(0);
    await expect(content.locator("[onerror]")).toHaveCount(0);

    // A javascript: link is plain text; http, https and mailto links work and tell the target nothing.
    await expect(content.getByText("this one")).toBeVisible();
    await expect(content.getByRole("link", { name: "this one" })).toHaveCount(0);
    const docs = content.getByRole("link", { name: "button docs" });
    await expect(docs).toHaveAttribute("href", "https://kolamui.com/docs/components/button");
    await expect(docs).toHaveAttribute("rel", "noopener noreferrer");
    const mail = content.getByRole("link", { name: "support" });
    await expect(mail).toHaveAttribute("href", "mailto:support@example.com");
    await expect(mail).toHaveAttribute("rel", "noopener noreferrer");
    for (const href of await content
      .locator("a")
      .evaluateAll((links) => links.map((link) => link.getAttribute("href") ?? ""))) {
      expect(href).toMatch(/^(https?|mailto):/);
    }

    // A remote image is a link named by its alt text, and nothing is fetched from its URL.
    const image = content.getByRole("link", { name: "Seat usage chart" });
    await expect(image).toHaveAttribute("href", "https://example.com/seats.png");
    await expect(image).toHaveAttribute("rel", "noopener noreferrer");
    await page.waitForLoadState("networkidle");
    expect(requests.filter((url) => url.includes("example.com"))).toEqual([]);
    expect(dialogs).toEqual([]);
  });

  test("renders a fence as a code block in its language, and a table as a table", async ({
    page,
  }) => {
    await open(page, "example=markdown");
    const content = markdown(assistant(page));
    const block = content.locator("[data-slot=code-block]");
    await expect(block).toHaveCount(1);
    await expect(block.locator("pre")).toContainText(
      'import { Button } from "@/components/ui/button";',
    );
    await expect(block.getByRole("button", { name: "Copy code" })).toBeVisible();
    // tsx colours: the keyword takes the code keyword token once the highlighter has loaded.
    const keyword = block.locator("pre span[style]", { hasText: /^import$/ }).first();
    await expect(keyword).toBeVisible({ timeout: 15_000 });
    const [shown, token] = await withToken(keyword, "color", "--code-keyword");
    expect(shown).toBe(token);
    await expect(content.getByRole("table")).toBeVisible();
    await expect(content.getByRole("cell", { name: "Business" })).toBeVisible();
  });

  test("centres a system turn in muted text with no avatar or actions", async ({ page }) => {
    await open(page, "example=conversation");
    const system = page.locator("main [data-slot=message][data-role=system]");
    await expect(system).toHaveText("Asha Kumar started a chat with Acme Assistant");
    const [shown, token] = await withToken(system, "color", "--muted-foreground");
    expect(shown).toBe(token);
    expect(await system.evaluate((el) => getComputedStyle(el).textAlign)).toBe("center");
    await expect(system.locator("[data-slot=avatar]")).toHaveCount(0);
    await expect(system.getByRole("button")).toHaveCount(0);
  });
});
