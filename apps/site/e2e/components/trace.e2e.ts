import { expect, type Locator, type Page, test } from "@playwright/test";

const looks = [
  { name: "light", query: "mode=light" },
  { name: "dark", query: "mode=dark" },
  { name: "high contrast", query: "theme=high-contrast" },
];
const primitives = ["base-ui", "radix"];

async function open(page: Page, query = "") {
  await page.goto(`/preview/trace${query ? `?${query}` : ""}`);
  await expect(page.locator("main[data-ready]")).toBeVisible();
}

type Property = "backgroundColor" | "color" | "borderTopColor";

/** The computed value of `property` on the element, and of the token where the element sits. */
function withToken(locator: Locator, property: Property, token: string) {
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

async function expectToken(locator: Locator, property: Property, token: string) {
  const [shown, expected] = await withToken(locator, property, token);
  expect(shown, `${property} is ${token}`).toBe(expected);
}

const box = async (locator: Locator) =>
  (await locator.boundingBox()) as { x: number; y: number; width: number; height: number };

/** The step titled `title`, found inside `scope`. */
const step = (scope: Locator, title: string) =>
  scope.locator("[data-slot=trace-step]").filter({
    has: scope.page().locator("[data-slot=trace-title]", { hasText: new RegExp(`^${title}$`) }),
  });
/** A step's own row: the button when it has detail, the plain row otherwise. */
const row = (step: Locator) => step.locator("[data-trace-row]").first();
const seconds = (value: string) => Number.parseFloat(value) * (value.endsWith("ms") ? 0.001 : 1);

test.describe("US-CMP-50 Trace", () => {
  for (const look of looks) {
    test(`shows each step with its icon, title, duration and status in words in ${look.name}`, async ({
      page,
    }) => {
      await open(page, `view=states&${look.query}`);
      const list = page.getByRole("list", { name: "Running" });
      await expectToken(list, "backgroundColor", "--surface");
      await expectToken(list, "borderTopColor", "--border");
      expect(
        await list.evaluate((el) => Number.parseFloat(getComputedStyle(el).borderTopLeftRadius)),
      ).toBe(12);

      const search = step(list, "Searched the docs");
      await expect(search.locator("[data-slot=trace-description]")).toHaveText(/seat limits/);
      await expect(search.locator("[data-slot=trace-duration]")).toHaveText(/1\.2 s/);
      expect(
        await search
          .locator("[data-slot=trace-duration]")
          .evaluate((el) => getComputedStyle(el).fontVariantNumeric),
      ).toContain("tabular-nums");
      const tile = search.locator("[data-slot=trace-icon]");
      expect(await box(tile)).toMatchObject({ width: 24, height: 24 });
      await expectToken(tile, "backgroundColor", "--muted");

      const done = search.locator("[data-slot=trace-status]");
      await expect(done).toHaveText(/Done/);
      await expectToken(done, "color", "--success-text");
      const writing = step(list, "Writing the answer").locator("[data-slot=trace-status]");
      await expect(writing).toHaveText(/Running/);
      await expectToken(writing, "color", "--accent-text");
      await expect(writing.locator("[data-slot=spinner]")).toBeVisible();

      const failed = step(page.getByRole("list", { name: "Error" }), "fetch_invoice");
      await expect(failed.locator("[data-slot=trace-status]")).toHaveText(/Failed/);
      await expectToken(failed.locator("[data-slot=trace-status]"), "color", "--danger-text");
      await expect(failed.locator("[data-slot=trace-description]")).toHaveText(
        /Couldn't reach api\.acme\.dev\. Timed out after 30 s\./,
      );
      const skipped = step(page.getByRole("list", { name: "Error" }), "Write the summary");
      await expect(skipped.locator("[data-slot=trace-status]")).toHaveText(/Skipped/);
      await expectToken(skipped.locator("[data-slot=trace-status]"), "color", "--muted-foreground");
      await expect(skipped.locator("[data-slot=trace-description]")).toHaveText(
        /Skipped because the step before failed\./,
      );
      const waiting = step(page.getByRole("list", { name: "Subagent" }), "Wrote the comparison");
      await expect(waiting.locator("[data-slot=trace-status]")).toHaveText(/Waiting/);
      const [circle, faint] = await waiting.locator("[data-slot=trace-status]").evaluate((el) => {
        const probe = document.createElement("span");
        probe.style.color = "var(--faint-foreground)";
        el.appendChild(probe);
        const expected = getComputedStyle(probe).color;
        probe.remove();
        return [getComputedStyle(el.querySelector("svg") as Element).color, expected];
      });
      expect(circle).toBe(faint);
      await expectToken(waiting.locator("[data-slot=trace-status]"), "color", "--muted-foreground");
    });
  }

  test("makes rows 36 px tall, and compact rows 28 px with the description hidden", async ({
    page,
  }) => {
    await open(page, "view=states");
    const list = page.getByRole("list", { name: "Running" });
    expect((await box(row(step(list, "Read 3 pages")))).height).toBe(36);
    expect((await box(row(step(list, "Searched the docs")))).height).toBeGreaterThanOrEqual(36);
    const compact = page.getByRole("list", { name: "Compact" });
    const tight = row(step(compact, "Searched the docs"));
    expect((await box(tight)).height).toBe(28);
    expect(
      (await box(step(compact, "Searched the docs").locator("[data-slot=trace-description]")))
        .width,
    ).toBeLessThanOrEqual(1);
  });

  test("shimmers a running title, and with reduced motion stops it and turns the spinner 3× slower", async ({
    page,
  }) => {
    await open(page, "view=states");
    const running = step(page.getByRole("list", { name: "Running" }), "Writing the answer");
    const sheen = () =>
      running.locator("[data-slot=trace-title]").evaluate((el) => {
        const after = getComputedStyle(el, "::after");
        return { name: after.animationName, display: after.display };
      });
    const turn = () =>
      running
        .locator("[data-slot=spinner] svg")
        .evaluate((el) => getComputedStyle(el).animationDuration);
    expect((await sheen()).name).toBe("kolam-shimmer");
    const normal = seconds(await turn());
    await page.emulateMedia({ reducedMotion: "reduce" });
    expect(await sheen()).toEqual({ name: "none", display: "none" });
    expect(seconds(await turn())).toBeCloseTo(normal * 3);
  });

  for (const primitive of primitives) {
    test(`opens a tool call with Enter and Space, showing its input and output (${primitive})`, async ({
      page,
    }) => {
      await open(page, `primitives=${primitive}`);
      const list = page.getByRole("list", { name: "Steps" });
      const trigger = list.getByRole("button", { name: /Searched the docs/ });
      await expect(trigger).toHaveAttribute("aria-expanded", "false");
      // Only steps with detail are buttons.
      await expect(list.locator("button[data-trace-row]")).toHaveCount(2);
      await trigger.focus();
      await page.keyboard.press("Enter");
      await expect(trigger).toHaveAttribute("aria-expanded", "true");
      const input = list.locator("[data-slot=trace-input]");
      await expect(input).toBeVisible();
      await expect(input.locator("[data-slot=code-block]")).toContainText('"query": "seat limits"');
      const output = list.locator("[data-slot=trace-output]");
      await expect(output).toContainText("3 pages: Plans, Team seats, Billing FAQ");
      await expect(output.locator("[data-slot=code-block]")).toHaveCount(0);
      // The detail lines up with the title.
      const title = await box(step(list, "Searched the docs").locator("[data-slot=trace-title]"));
      const label = await box(input.getByText("Input", { exact: true }));
      expect(Math.abs(label.x - title.x)).toBeLessThanOrEqual(1);
      await page.keyboard.press("Space");
      await expect(trigger).toHaveAttribute("aria-expanded", "false");
      await expect(input).toBeHidden();
    });

    test(`shows a subagent's steps indented under it as a nested list (${primitive})`, async ({
      page,
    }) => {
      await open(page, `example=agent&primitives=${primitive}`);
      const list = page.getByRole("list", { name: "Steps" });
      const research = list.getByRole("button", { name: /Research agent/ });
      await research.click();
      await expect(research).toHaveAttribute("aria-expanded", "true");
      const nested = list.locator("ol[data-slot=trace-steps]");
      await expect(nested.getByRole("listitem")).toHaveCount(3);
      const parent = await box(
        step(list, "Research agent").locator("[data-slot=trace-icon]").first(),
      );
      const child = await box(
        step(nested, "Searched the web").locator("[data-slot=trace-icon]").first(),
      );
      expect(child.x).toBeGreaterThan(parent.x + 24);
      // A nested step with JSON output opens to a code block.
      await nested.getByRole("button", { name: /Searched the web/ }).click();
      await expect(nested.locator("[data-slot=trace-output] [data-slot=code-block]")).toContainText(
        '"results": 5',
      );
    });
  }

  test("reads each row's status word with it", async ({ page }) => {
    await open(page);
    const list = page.getByRole("list", { name: "Steps" });
    await expect(
      list.getByRole("button", { name: /Searched the docs.*seat limits.*1\.2 s.*Done/ }),
    ).toBeVisible();
    await expect(list.getByRole("listitem")).toHaveCount(4);
    const items = await list.getByRole("listitem").allInnerTexts();
    expect(items.join(" ")).toMatch(/Running/);
    expect(items.join(" ")).toMatch(/Waiting/);
  });

  test("lets the app track which steps are open in the compact example", async ({ page }) => {
    await open(page, "example=compact");
    await page.getByRole("button", { name: /Searched the docs/ }).click();
    await expect(page.locator("main").getByText("Open: search")).toBeVisible();
  });

  test("mirrors right to left: the status sits at the start edge", async ({ page }) => {
    await open(page, "view=states");
    await page.evaluate(() => document.documentElement.setAttribute("dir", "rtl"));
    const search = step(page.getByRole("list", { name: "Running" }), "Searched the docs");
    const tile = await box(search.locator("[data-slot=trace-icon]"));
    const status = await box(search.locator("[data-slot=trace-status]"));
    expect(status.x).toBeLessThan(tile.x);
  });

  test.describe("on touch screens", () => {
    test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 800 } });

    test("makes rows 44 px tall", async ({ page }) => {
      await open(page);
      const list = page.getByRole("list", { name: "Steps" });
      expect((await box(row(step(list, "Read 3 pages")))).height).toBe(44);
      expect((await box(row(step(list, "Writing the answer")))).height).toBe(44);
    });
  });
});
