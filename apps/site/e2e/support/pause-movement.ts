import type { Page } from "@playwright/test";

/**
 * Presses Pause on the stage of a playground whose item keeps going by itself, so a check doesn't
 * catch the words of one card half faded into the next.
 */
export async function pauseMovement(page: Page): Promise<void> {
  const pause = page
    .getByTestId("playground-stage")
    .getByRole("button", { name: "Pause", exact: true });
  if ((await pause.count()) === 1) await pause.click();
}
