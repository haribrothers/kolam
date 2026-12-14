import { expect, type Locator, type Page, test } from "@playwright/test";

const looks = [
  { name: "light", query: "mode=light" },
  { name: "dark", query: "mode=dark" },
  { name: "high contrast", query: "theme=high-contrast" },
];
const primitives = ["base-ui", "radix"];

async function open(page: Page, query = "") {
  await page.goto(`/preview/marker${query ? `?${query}` : ""}`);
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

const marker = (page: Page, text: string) =>
  page.locator("main [data-slot=marker]", { hasText: text });
/** The animation on the label's sheen. */
const sheen = (label: Locator) =>
  label.evaluate((el) => {
    const after = getComputedStyle(el, "::after");
    return { name: after.animationName, duration: after.animationDuration, display: after.display };
  });
const seconds = (value: string) => Number.parseFloat(value) * (value.endsWith("ms") ? 0.001 : 1);

test.describe("US-CMP-47 Marker", () => {
  for (const look of looks) {
    test(`shows a running status with a spinner and a shimmer in a polite status region in ${look.name}`, async ({
      page,
    }) => {
      await open(page, `view=states&${look.query}`);
      const status = marker(page, "Searching the docs…");
      await expect(status).toHaveRole("status");
      await expect(status.locator("[data-slot=spinner] svg")).toBeVisible();
      const label = status.locator("[data-slot=marker-label]");
      const [shown, token] = await withToken(label, "color", "--muted-foreground");
      expect(shown).toBe(token);
      // The skeleton's sheen: one linear sweep per --duration-loop, clipped to the label.
      const loop = await page.evaluate(() =>
        getComputedStyle(document.documentElement).getPropertyValue("--duration-loop").trim(),
      );
      const running = await sheen(label);
      expect(running.name).toBe("kolam-shimmer");
      expect(seconds(running.duration)).toBeCloseTo(seconds(loop));
      expect(await label.evaluate((el) => getComputedStyle(el).overflow)).toBe("hidden");

      const done = marker(page, "Searched 12 pages in 2.4 s");
      await expect(done).toHaveRole("status");
      const check = done.locator("[data-slot=marker-icon]");
      const [checkColour, success] = await withToken(check, "color", "--success-text");
      expect(checkColour).toBe(success);
      await expect(done.locator("[data-slot=spinner]")).toHaveCount(0);
    });
  }

  test("stops the shimmer and slows the spinner 3× with reduced motion", async ({ page }) => {
    await open(page, "view=states");
    const status = marker(page, "Searching the docs…");
    const turn = () =>
      status
        .locator("[data-slot=spinner] svg")
        .evaluate((el) => getComputedStyle(el).animationDuration);
    const normal = seconds(await turn());
    expect((await sheen(status.locator("[data-slot=marker-label]"))).name).toBe("kolam-shimmer");

    await page.emulateMedia({ reducedMotion: "reduce" });
    const reduced = await sheen(status.locator("[data-slot=marker-label]"));
    expect(reduced.display).toBe("none");
    expect(reduced.name).toBe("none");
    expect(seconds(await turn())).toBeCloseTo(normal * 3);
  });

  test("turns from running to done in the same row", async ({ page }) => {
    await open(page, "example=thread");
    const status = page.locator("main").getByRole("status");
    await expect(status).toHaveText("Searching the docs…");
    await status.evaluate((el) => el.setAttribute("data-first", ""));
    await expect(status).toHaveText("Searched 12 pages in 2.4 s", { timeout: 10_000 });
    await expect(page.locator("main [data-slot=marker][data-variant=status]")).toHaveCount(1);
    // The same live region changed, so the new words are announced politely.
    await expect(status).toHaveAttribute("data-first", "");
  });

  for (const look of looks) {
    test(`draws a separator named by its label, and an accent one, in ${look.name}`, async ({
      page,
    }) => {
      await open(page, `view=states&${look.query}`);
      const today = page.locator("main").getByRole("separator", { name: "Today" });
      await expect(today).toBeVisible();
      const lines = today.locator("[data-slot=marker-line]");
      await expect(lines).toHaveCount(2);
      const label = (await today.locator("[data-slot=marker-label]").boundingBox()) as {
        x: number;
        width: number;
        height: number;
      };
      const first = (await lines.first().boundingBox()) as { x: number; width: number };
      const last = (await lines.last().boundingBox()) as { x: number; width: number };
      expect(first.width).toBeGreaterThan(16);
      expect(last.width).toBeGreaterThan(16);
      expect(first.x + first.width).toBeLessThanOrEqual(label.x);
      expect(last.x).toBeGreaterThanOrEqual(label.x + label.width);
      let [shown, token] = await withToken(lines.first(), "backgroundColor", "--border");
      expect(shown).toBe(token);
      expect(
        await today
          .locator("[data-slot=marker-label]")
          .evaluate((el) => getComputedStyle(el).fontSize),
      ).toBe("12px");

      const fresh = page.locator("main").getByRole("separator", { name: "3 new messages" });
      [shown, token] = await withToken(
        fresh.locator("[data-slot=marker-label]"),
        "color",
        "--accent-text",
      );
      expect(shown).toBe(token);
      [shown, token] = await withToken(
        fresh.locator("[data-slot=marker-line]").first(),
        "backgroundColor",
        "--accent",
      );
      expect(shown).toBe(token);
    });

    test(`shows a note with a 20 px avatar, muted text and the name in the foreground in ${look.name}`, async ({
      page,
    }) => {
      await open(page, `view=states&${look.query}`);
      const note = marker(page, "joined the chat");
      await expect(note).toHaveText(/Asha Kumar joined the chat · 10:31/);
      const avatar = note.locator("[data-slot=avatar]");
      const box = (await avatar.boundingBox()) as { width: number; height: number };
      expect([box.width, box.height]).toEqual([20, 20]);
      let [shown, token] = await withToken(
        note.locator("[data-slot=marker-label]"),
        "color",
        "--muted-foreground",
      );
      expect(shown).toBe(token);
      [shown, token] = await withToken(
        note.locator("[data-slot=marker-label] b"),
        "color",
        "--foreground",
      );
      expect(shown).toBe(token);
      expect(
        await note
          .locator("[data-slot=marker-label]")
          .evaluate((el) => getComputedStyle(el).fontSize),
      ).toBe("13px");
    });
  }

  for (const primitive of primitives) {
    test(`makes only the bordered row's action a Tab stop (${primitive})`, async ({ page }) => {
      await open(page, `view=states&primitives=${primitive}`);
      const focusable = await page
        .locator("main [data-slot=marker]")
        .evaluateAll((markers) =>
          markers.flatMap((el) =>
            [...el.querySelectorAll<HTMLElement>("a, button, input, [tabindex]")]
              .filter((node) => node.tabIndex >= 0)
              .map((node) => node.textContent),
          ),
        );
      expect(focusable).toEqual(["Show summary"]);
      expect(
        await page
          .locator("main [data-slot=marker]")
          .evaluateAll((markers) => markers.filter((el) => el.tabIndex >= 0).length),
      ).toBe(0);

      await open(page, `example=thread&primitives=${primitive}`);
      await page.keyboard.press("Tab");
      const show = page.locator("main").getByRole("button", { name: "Show summary" });
      await expect(show).toBeFocused();
      expect(await show.evaluate((el) => getComputedStyle(el).boxShadow)).toMatch(
        /0px 0px 0px 2px.*0px 0px 0px 4px/,
      );
      await page.keyboard.press("Enter");
      await expect(page.locator("main").getByText("Asha asked about seat limits")).toBeVisible();
    });
  }

  test("draws the bordered row on the surface with a 1 px border and 10 px corners", async ({
    page,
  }) => {
    await open(page, "view=states");
    const row = page.locator("main [data-slot=marker][data-variant=bordered]");
    const style = await row.evaluate((el) => {
      const s = getComputedStyle(el);
      return {
        radius: s.borderTopLeftRadius,
        width: s.borderTopWidth,
        padding: [s.paddingTop, s.paddingInlineStart],
      };
    });
    expect(style).toEqual({ radius: "10px", width: "1px", padding: ["10px", "12px"] });
    let [shown, token] = await withToken(row, "backgroundColor", "--surface");
    expect(shown).toBe(token);
    [shown, token] = await withToken(row, "borderTopColor", "--border");
    expect(shown).toBe(token);
  });

  test("mirrors right to left: the action sits at the start edge", async ({ page }) => {
    await open(page, "view=states");
    const row = page.locator("main [data-slot=marker][data-variant=bordered]");
    const action = row.locator("[data-slot=marker-action]");
    const sides = async () => {
      const outer = (await row.boundingBox()) as { x: number; width: number };
      const inner = (await action.boundingBox()) as { x: number; width: number };
      return {
        left: Math.round(inner.x - outer.x),
        right: Math.round(outer.x + outer.width - inner.x - inner.width),
      };
    };
    const ltr = await sides();
    expect(ltr.right).toBeLessThan(ltr.left);
    await page.evaluate(() => document.documentElement.setAttribute("dir", "rtl"));
    const rtl = await sides();
    expect(rtl.left).toBeLessThan(rtl.right);
  });
});
