import type { Page } from "@playwright/test";

/** Makes the page report another operating system, for shortcuts that differ per platform. */
export async function emulatePlatform(page: Page, platform: "MacIntel" | "Win32") {
  await page.addInitScript((value) => {
    Object.defineProperty(Navigator.prototype, "platform", { get: () => value });
    Object.defineProperty(Navigator.prototype, "userAgentData", { get: () => undefined });
  }, platform);
}
