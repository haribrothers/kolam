import { expect, test } from "@playwright/test";
import { contrastOf, gridOf, isDark, openBlock, place } from "./support/block-preview";

test.describe("US-BLK-19 Pricing tiers with a billing toggle", () => {
  test("lines the buttons up at the foot of three cards, and stacks them under 1024 px", async ({
    page,
  }) => {
    const block = await openBlock(page, "pricing-02");
    const cards = block.locator("[data-plan]");
    const buttons = cards.getByRole("link");
    expect(await gridOf(cards)).toEqual({ columns: 3, rows: 1 });
    expect((await gridOf(buttons)).rows).toBe(1);
    // The lists start level too, with or without a line about billing over them.
    for (const billing of ["Monthly", "Yearly"]) {
      await block.getByRole("radio", { name: billing }).click();
      expect((await gridOf(cards.locator("ul"))).rows, billing).toBe(1);
    }
    for (const width of [1023, 390]) {
      await page.setViewportSize({ width, height: 900 });
      expect(await gridOf(cards), `${width} px`).toEqual({ columns: 1, rows: 3 });
      const tops = [];
      for (const name of ["Starter", "Pro", "Team"]) {
        tops.push((await place(block.locator(`[data-plan="${name}"]`))).y);
      }
      expect(tops, `${width} px`).toEqual(tops.toSorted((a, b) => a - b));
    }
  });

  test("keeps the highlighted card dark in both modes, with the only accent button", async ({
    page,
  }) => {
    for (const mode of ["light", "dark"]) {
      const block = await openBlock(page, "pricing-02", { query: `?mode=${mode}` });
      const pro = block.locator('[data-plan="Pro"]');
      expect(await isDark(pro), mode).toBe(true);
      for (const text of ["per seat / month", "Most popular", "Start 14-day trial"]) {
        expect(
          await contrastOf(pro.getByText(text, { exact: true })),
          `${mode} · ${text}`,
        ).toBeGreaterThanOrEqual(4.5);
      }
      const accent = await pro
        .getByRole("link")
        .evaluate((el) => getComputedStyle(el).backgroundColor);
      const others = await block
        .locator("[data-plan]:not([data-plan=Pro])")
        .getByRole("link")
        .evaluateAll((links) => links.map((el) => getComputedStyle(el).backgroundColor));
      expect(others).toHaveLength(2);
      expect(others, mode).not.toContain(accent);
    }
  });

  test("sets the highlighted card apart by an accent border on a dark page only", async ({
    page,
  }) => {
    const borders: Record<string, { own: string; other: string; accent: string }> = {};
    for (const mode of ["light", "dark"]) {
      const block = await openBlock(page, "pricing-02", { query: `?mode=${mode}` });
      const border = (plan: string) =>
        block
          .locator(`[data-plan="${plan}"]`)
          .evaluate((el) => getComputedStyle(el).borderTopColor);
      borders[mode] = {
        own: await border("Pro"),
        other: await border("Team"),
        accent: await block
          .locator('[data-plan="Pro"]')
          .getByRole("link")
          .evaluate((el) => getComputedStyle(el).backgroundColor),
      };
    }
    expect(borders.dark?.own).toBe(borders.dark?.accent);
    expect(borders.dark?.own).not.toBe(borders.dark?.other);
    expect(borders.light?.own).not.toBe(borders.light?.accent);
    // On a light page it keeps the dark palette's own quiet border, as a dark card has.
    expect(borders.light?.own).toBe(borders.dark?.other);
  });
});
