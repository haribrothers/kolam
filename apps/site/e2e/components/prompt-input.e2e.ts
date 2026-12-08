import { expect, type Locator, type Page, test } from "@playwright/test";

const looks = [
  { name: "light", query: "mode=light" },
  { name: "dark", query: "mode=dark" },
  { name: "high contrast", query: "theme=high-contrast" },
];
const primitives = ["base-ui", "radix"];

async function open(page: Page, query = "") {
  await page.goto(`/preview/prompt-input${query ? `?${query}` : ""}`);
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

const panel = (page: Page, label: string) =>
  page.locator("main section").filter({ has: page.getByText(label, { exact: true }) });
const field = (scope: Page | Locator) => scope.getByRole("textbox", { name: "Message" });

test.describe("US-CMP-52 Prompt input", () => {
  for (const look of looks) {
    test(`draws a 16 px field on the surface with a 32 px round Send in ${look.name}`, async ({
      page,
    }) => {
      await open(page, `view=states&${look.query}`);
      const typing = panel(page, "typing");
      const input = typing.locator("[data-slot=prompt-input]");
      await expectToken(input, "backgroundColor", "--surface");
      await expectToken(input, "borderTopColor", "--input");
      expect(
        await input.evaluate((el) => Number.parseFloat(getComputedStyle(el).borderTopLeftRadius)),
      ).toBe(16);
      const send = typing.getByRole("button", { name: "Send message" });
      await expect(send).toBeEnabled();
      expect(await box(send)).toMatchObject({ width: 32, height: 32 });
      expect(
        await send.evaluate((el) => Number.parseFloat(getComputedStyle(el).borderTopLeftRadius)),
      ).toBeGreaterThanOrEqual(16);
      await expectToken(send, "backgroundColor", "--primary");
      for (const name of ["Attach files", "Tools"]) {
        expect(await box(typing.getByRole("button", { name }))).toMatchObject({
          width: 28,
          height: 28,
        });
      }
      const empty = field(panel(page, "empty"));
      await expect(empty).toHaveAttribute("placeholder", "Ask Acme Assistant anything");
      await expect(
        panel(page, "empty").getByRole("button", { name: "Send message" }),
      ).toBeDisabled();
    });

    test(`shows the ring edge and soft halo while the text area has focus in ${look.name}`, async ({
      page,
    }) => {
      await open(page, look.query);
      const input = page.locator("main [data-slot=prompt-input]");
      const resting = await input.evaluate((el) => getComputedStyle(el).boxShadow);
      await field(page).focus();
      // The edge and halo ease in over --duration-fast.
      await expect
        .poll(async () => {
          const [shown, token] = await withToken(input, "borderTopColor", "--ring");
          return shown === token;
        })
        .toBe(true);
      const focused = await input.evaluate((el) => getComputedStyle(el).boxShadow);
      expect(focused).not.toBe(resting);
      expect(focused).not.toBe("none");
    });
  }

  test("shows attachments, the text area, Attach files, Tools, the model menu and Send in order", async ({
    page,
  }) => {
    await open(page, "view=states");
    const scope = panel(page, "with attachments");
    const parts = [
      scope.locator("[data-slot=prompt-input-attachments]"),
      field(scope),
      scope.getByRole("button", { name: "Attach files" }),
      scope.getByRole("button", { name: "Tools" }),
      scope.getByRole("button", { name: /Standard/ }),
      scope.getByRole("button", { name: "Send message" }),
    ];
    const boxes = [];
    for (const part of parts) boxes.push(await box(part));
    // Attachments, then the text area, then the toolbar left to right.
    expect(boxes[0]?.y).toBeLessThan(boxes[1]?.y ?? 0);
    expect(boxes[1]?.y).toBeLessThan(boxes[2]?.y ?? 0);
    for (let i = 3; i < boxes.length; i++) {
      expect(boxes[i]?.x).toBeGreaterThan(boxes[i - 1]?.x ?? 0);
    }
    await expect(scope.getByRole("button", { name: /Standard/ })).toHaveText("Standard");
  });

  test("sends with Enter, adds a line with Shift + Enter, and turns Send into Stop while the reply streams", async ({
    page,
  }) => {
    await open(page);
    const send = page.locator("main").getByRole("button", { name: "Send message" });
    await expect(send).toBeDisabled();
    await field(page).click();
    await page.keyboard.type("Compare the plans");
    await expect(send).toBeEnabled();
    await page.keyboard.press("Shift+Enter");
    await page.keyboard.type("for 25 people");
    await expect(field(page)).toHaveValue("Compare the plans\nfor 25 people");
    await page.keyboard.press("Enter");
    await expect(field(page)).toHaveValue("");
    const stop = page.locator("main").getByRole("button", { name: "Stop the reply" });
    await expect(stop).toBeEnabled();
    await expect(page.locator("main")).toContainText("Acme Assistant is replying…");
    await stop.click();
    await expect(send).toBeVisible();
    await expect(page.locator("main")).toContainText('Sent "Compare the plans\nfor 25 people"');
  });

  test("grows up to 8 lines and scrolls after that", async ({ page }) => {
    await open(page);
    const text = field(page);
    const one = (await box(text)).height;
    await text.fill(Array.from({ length: 4 }, (_, i) => `Line ${i + 1}`).join("\n"));
    const four = (await box(text)).height;
    expect(four).toBeGreaterThan(one * 2.5);
    await text.fill(Array.from({ length: 12 }, (_, i) => `Line ${i + 1}`).join("\n"));
    const twelve = await text.evaluate((el) => ({
      height: el.clientHeight,
      scrolls: el.scrollHeight > el.clientHeight,
      line: Number.parseFloat(getComputedStyle(el).lineHeight),
      padding:
        Number.parseFloat(getComputedStyle(el).paddingTop) +
        Number.parseFloat(getComputedStyle(el).paddingBottom),
    }));
    expect(twelve.scrolls).toBe(true);
    expect(Math.round((twelve.height - twelve.padding) / twelve.line)).toBe(8);
  });

  test("adds picked files as attachments, which enable Send", async ({ page }) => {
    await open(page);
    await page.locator("main [data-slot=prompt-input-file]").setInputFiles({
      name: "q4-report.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("q4"),
    });
    await expect(page.locator("main [data-slot=attachment]")).toContainText("q4-report.pdf");
    await expect(page.locator("main").getByRole("button", { name: "Send message" })).toBeEnabled();
    await page.locator("main").getByRole("button", { name: "Send message" }).click();
    await expect(page.locator("main [data-slot=attachment]")).toHaveCount(0);
  });

  for (const primitive of primitives) {
    test(`lists the app's models with the current one checked and picks another (${primitive})`, async ({
      page,
    }) => {
      await open(page, `primitives=${primitive}`);
      const trigger = page.locator("main").getByRole("button", { name: /Standard/ });
      await trigger.focus();
      await page.keyboard.press("Enter");
      const menu = page.getByRole("menu");
      await expect(menu.getByRole("menuitemradio")).toHaveCount(2);
      await expect(menu.getByRole("menuitemradio", { name: /Standard/ })).toHaveAttribute(
        "aria-checked",
        "true",
      );
      await menu.getByRole("menuitemradio", { name: /Deep research/ }).click();
      await expect(menu.getByRole("menuitemradio", { name: /Deep research/ })).toHaveAttribute(
        "aria-checked",
        "true",
      );
      await page.keyboard.press("Escape");
      await expect(menu).toBeHidden();
      await expect(
        page.locator("main").getByRole("button", { name: /Deep research/ }),
      ).toBeVisible();
    });

    test(`opens the tools menu and the attach tooltip (${primitive})`, async ({ page }) => {
      await open(page, `primitives=${primitive}`);
      await page.locator("main").getByRole("button", { name: "Tools" }).focus();
      await page.keyboard.press("Enter");
      await expect(page.getByRole("menuitem", { name: "Search the docs" })).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(page.locator("main").getByRole("button", { name: "Tools" })).toBeFocused();
      await page.locator("main").getByRole("button", { name: "Attach files" }).hover();
      await expect(page.locator("[data-slot=tooltip]")).toHaveText("Attach files");
    });
  }

  test("dims to 50% when disabled, takes nothing and shows the note under it", async ({ page }) => {
    await open(page, "view=states");
    const scope = panel(page, "disabled · limit reached");
    const input = scope.locator("[data-slot=prompt-input]");
    expect(await input.evaluate((el) => getComputedStyle(el).opacity)).toBe("0.5");
    await expect(field(scope)).toBeDisabled();
    await expect(scope.getByRole("button", { name: "Send message" })).toBeDisabled();
    const note = scope.locator("[data-slot=prompt-input-note]");
    await expect(note).toHaveText("You've used today's 50 messages. More are available at 00:00.");
    expect((await box(note)).y).toBeGreaterThan((await box(input)).y + (await box(input)).height);
  });

  test("keeps the compact variant one line tall until the text grows", async ({ page }) => {
    await open(page, "example=compact");
    const input = page.locator("main [data-slot=prompt-input]");
    const send = await box(page.locator("main").getByRole("button", { name: "Send message" }));
    const text = await box(field(page));
    const frame = await box(input);
    // The text and Send share one row.
    expect(Math.abs(send.y + send.height - (text.y + text.height))).toBeLessThanOrEqual(6);
    expect(frame.height).toBeLessThan(60);
    await field(page).fill("One\nTwo\nThree");
    expect((await box(input)).height).toBeGreaterThan(frame.height);
  });

  test("mirrors right to left: Send sits at the left end", async ({ page }) => {
    await open(page, "view=states");
    await page.evaluate(() => document.documentElement.setAttribute("dir", "rtl"));
    const scope = panel(page, "typing");
    const send = await box(scope.getByRole("button", { name: "Send message" }));
    const attach = await box(scope.getByRole("button", { name: "Attach files" }));
    expect(send.x).toBeLessThan(attach.x);
  });
});
