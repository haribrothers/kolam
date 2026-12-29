import { hydrated as ready } from "./support/home-motion";
import { expect, type Page, test } from "./support/test";

const command = "npx kolamui@latest init";
const hero = (page: Page) => page.locator("section[aria-labelledby=home-title]");
const copyButton = (page: Page) =>
  hero(page).locator("[data-slot=install-command]").getByRole("button");

test.describe("US-SITE-01 hero install command", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("shows the headline, lead, both buttons and the command box in order", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "The UI kit you copy, theme and own.",
    );
    await expect(hero(page)).toContainText(
      "Components, blocks and templates for React. One command to add, one file to own.",
    );
    const boxes = await Promise.all(
      [
        page.getByRole("heading", { level: 1 }),
        hero(page).getByRole("link", { name: "Get started" }),
        hero(page).getByRole("link", { name: "Browse components" }),
        hero(page).locator("[data-slot=install-command]"),
      ].map(async (locator) => (await locator.boundingBox())?.y ?? -1),
    );
    expect(boxes[0]).toBeLessThan(boxes[1] ?? 0);
    expect(boxes[1]).toBe(boxes[2]);
    expect(boxes[2]).toBeLessThan(boxes[3] ?? 0);
    const box = hero(page).locator("[data-slot=install-command]");
    await expect(box).toHaveText(`$${command}Copy`);
    await expect(copyButton(page)).toHaveText("Copy");
  });

  for (const how of ["click", "Enter", "Space"] as const) {
    test(`copies the command without the prompt on ${how} and confirms it for 2 seconds`, async ({
      page,
      context,
    }) => {
      await context.grantPermissions(["clipboard-read", "clipboard-write"]);
      await page.goto("/");
      await ready(page);
      const button = copyButton(page);
      // Timestamps of the label's changes, taken in the page so a slow runner can't stretch them.
      await button.evaluate((el) => {
        const marks: { text: string; at: number }[] = [];
        (window as unknown as { copyMarks: typeof marks }).copyMarks = marks;
        new MutationObserver(() =>
          marks.push({ text: el.textContent ?? "", at: performance.now() }),
        ).observe(el, { childList: true, subtree: true, characterData: true });
      });
      // The page's hydration signal can come from a section lower down, so press again until the
      // hero's own button has hydrated and answers.
      const status = hero(page).locator("[data-slot=install-command] [role=status]");
      await expect(async () => {
        if (how === "click") await button.click();
        else {
          await button.focus();
          await page.keyboard.press(how);
        }
        await expect(button).toHaveText("Copied", { timeout: 1_000 });
        // Announced politely, with the label.
        await expect(status).toHaveText("Copied", { timeout: 1_000 });
      }).toPass({ timeout: 15_000 });
      expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(command);
      await expect(button).toHaveText("Copy", { timeout: 5_000 });
      // "Copied" showed for about 2 seconds, measured from its last start to its end.
      const shown = await page.evaluate(() => {
        const marks = (window as unknown as { copyMarks: { text: string; at: number }[] })
          .copyMarks;
        const end = marks.findLast((m) => m.text === "Copy");
        const start = marks.findLast((m) => m.text === "Copied" && m.at < (end?.at ?? 0));
        return (end?.at ?? 0) - (start?.at ?? 0);
      });
      expect(shown).toBeGreaterThan(1_800);
      expect(shown).toBeLessThan(2_600);
    });
  }

  test("selects the command and says copying failed when the clipboard is blocked", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", {
        value: { writeText: () => Promise.reject(new Error("Blocked")) },
      });
    });
    await page.goto("/");
    await ready(page);
    await expect(async () => {
      await copyButton(page).click();
      await expect(hero(page).locator("[data-slot=install-command] [role=status]")).toContainText(
        "Couldn't copy",
        { timeout: 1_000 },
      );
    }).toPass({ timeout: 15_000 });
    expect(await page.evaluate(() => window.getSelection()?.toString())).toBe(command);
  });

  test("goes to Installation from Get started and links the component index", async ({ page }) => {
    await page.goto("/");
    await expect(hero(page).getByRole("link", { name: "Browse components" })).toHaveAttribute(
      "href",
      "/docs/components",
    );
    await ready(page);
    await hero(page).getByRole("link", { name: "Get started" }).click();
    await expect(page).toHaveURL(/\/docs\/installation$/, { timeout: 30_000 });
  });

  test("hides the Kolam Studio pill until phase 5 ships", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText("Kolam Studio is here")).toHaveCount(0);
  });

  test("links the pill to Studio once phase 5 has shipped", async ({ page }) => {
    await page.goto("/system/home-preview");
    const pill = page.getByRole("link", { name: /Kolam Studio is here/ });
    await expect(pill).toContainText("New");
    await expect(pill).toHaveAttribute("href", "/studio");
  });

  test("serves the headline as the only h1, with the hero text rendered without JavaScript", async ({
    page,
  }) => {
    await page.route("**/_next/static/**/*.js", (route) => route.abort());
    await page.goto("/", { waitUntil: "load" });
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("h1")).toHaveText("The UI kit you copy, theme and own.");
    await expect(hero(page)).toContainText("One command to add, one file to own.");
    await expect(hero(page).locator("[data-slot=install-command]")).toContainText(command);
  });

  test("labels the second button Components on a phone", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await expect(hero(page).getByRole("link", { name: "Components", exact: true })).toBeVisible();
    await expect(hero(page).getByRole("link", { name: "Browse components" })).toHaveCount(0);
  });
});
