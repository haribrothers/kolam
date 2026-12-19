import { expect, test } from "@playwright/test";
import { openBlock } from "./support/block-preview";

for (const [timezoneId, times] of [
  ["Asia/Kolkata", "Sunday, 6 Dec, from 1:00 to 2:00 AM IST"],
  ["Europe/Paris", "Saturday, 5 Dec, from 8:30 to 9:30 PM CET"],
] as const) {
  test.describe("US-BLK-39 Maintenance notice", () => {
    test.use({ timezoneId });

    test(`shows its times in ${timezoneId} and counts down by the minute`, async ({ page }) => {
      const problems: string[] = [];
      page.on("console", (message) => {
        if (message.type() === "error") problems.push(message.text());
      });
      await page.clock.install({ time: new Date("2027-03-01T10:00:00Z") });
      const block = await openBlock(page, "maintenance-01");
      await expect(block).toContainText(times);
      const timer = block.getByRole("timer");
      await expect(timer).toHaveText("5days22hours49min");
      await page.clock.fastForward("01:01");
      await expect(timer).toHaveText("5days22hours48min");
      await block.getByRole("button", { name: "Email me when it’s done" }).click();
      await expect(block.getByRole("button", { name: "We’ll email you" })).toBeDisabled();
      await page.clock.fastForward(143 * 60 * 60 * 1000);
      await expect(block.getByText("In progress")).toBeVisible();
      await expect(timer).toHaveCount(0);
      expect(problems).toEqual([]);
    });
  });
}
