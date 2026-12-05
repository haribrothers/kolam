import { expect, test } from "@playwright/test";

test.describe("US-CMP-27 Typography", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/preview/typography");
    await expect(page.locator("main[data-ready]")).toBeVisible();
  });

  test("sets h1 36, h2 28, h3 22, h4 18, body 15 and small 13 px", async ({ page }) => {
    const scale = page.getByTestId("scale");
    const size = (selector: string) =>
      scale
        .locator(selector)
        .first()
        .evaluate((el) => getComputedStyle(el).fontSize);
    expect(await size("h1")).toBe("36px");
    expect(await size("h2")).toBe("28px");
    expect(await size("h3")).toBe("22px");
    expect(await size("h4")).toBe("18px");
    expect(await size("p:not(.lead)")).toBe("15px");
    expect(await size("small")).toBe("13px");
    expect(await size("p.lead")).toBe("17px");
  });

  test("styles quotes, lists and inline code", async ({ page }) => {
    const scale = page.getByTestId("scale");
    const quote = await scale
      .locator("blockquote")
      .evaluate((el) => [
        getComputedStyle(el).borderInlineStartWidth,
        getComputedStyle(el).paddingInlineStart,
      ]);
    expect(quote).toEqual(["2px", "12px"]);
    expect(await scale.locator("ul").evaluate((el) => getComputedStyle(el).listStyleType)).toBe(
      "disc",
    );
    const code = await scale.locator("code").evaluate((el) => getComputedStyle(el).fontFamily);
    expect(code).toMatch(/mono/i);
  });

  test("keeps prose body lines under 72 characters at 15 px on a 1.6 line height", async ({
    page,
  }) => {
    const body = page.getByTestId("prose-body");
    expect(await body.evaluate((el) => getComputedStyle(el).fontSize)).toBe("15px");
    expect(await body.evaluate((el) => getComputedStyle(el).lineHeight)).toBe("24px");
    const lines = await body.evaluate((el) => {
      const text = el.firstChild as Text;
      const range = document.createRange();
      const lines = new Map<number, string>();
      for (let i = 0; i < text.length; i++) {
        range.setStart(text, i);
        range.setEnd(text, i + 1);
        const top = Math.round(range.getBoundingClientRect().top);
        lines.set(top, (lines.get(top) ?? "") + text.data[i]);
      }
      // The space a line breaks at is not part of the line.
      return [...lines.values()].map((line) => line.replace(/\s+/g, " ").trim().length);
    });
    expect(lines.length).toBeGreaterThan(3);
    for (const count of lines) expect(count).toBeLessThan(72);
    // Lines are long enough to read comfortably, not just short.
    expect(Math.max(...lines)).toBeGreaterThan(55);
  });
});
