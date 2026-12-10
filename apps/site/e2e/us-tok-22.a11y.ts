import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { openLooksShowcase, showcaseLooks } from "./looks-showcase";

// US-TOK-22: the looks showcase has no axe violations in every look, in light, dark and high
// contrast, on the default background.
const modes = ["Light", "Dark", "High contrast"] as const;

for (const [id, name] of showcaseLooks) {
  for (const mode of modes) {
    test(`US-TOK-22 the looks showcase has no axe violations · ${id} · ${mode}`, async ({
      page,
    }) => {
      const showcase = await openLooksShowcase(page);
      await showcase.pickLook(name);
      await showcase.pickMode(mode);
      await expect(showcase.stage).toHaveAttribute("data-look", id);
      await expect(showcase.stage).toHaveAttribute("data-mode", mode === "Dark" ? "dark" : "light");
      await page.evaluate(() => document.fonts.ready);
      const results = await new AxeBuilder({ page }).analyze();
      expect(results.violations).toEqual([]);
    });
  }
}
