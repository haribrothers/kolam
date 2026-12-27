import { expect, type Locator, type Page } from "@playwright/test";

/** The playground of a preset, an effect, a background or an interaction, for its browser tests. */

export const playgroundFrame = (page: Page) =>
  page.locator("[data-testid=effect-playground], [data-testid=preset-playground]");

/** Opens a page and waits until its playground has read its settings. */
export async function openAnimation(page: Page, path: string) {
  await page.goto(path);
  await expect(playgroundFrame(page)).toHaveAttribute("data-ready", "");
}

/** Opens the Preview or the Code tab, unless it is open already. */
export async function showView(page: Page, name: "Preview" | "Code") {
  const tab = playgroundFrame(page).getByRole("tab", { name, exact: true });
  if ((await tab.getAttribute("aria-selected")) !== "true") await tab.click();
  await expect(tab).toHaveAttribute("aria-selected", "true");
}

/** Opens the rail's Props or Style tab and returns the rail. */
export async function showRail(page: Page, name: "Props" | "Style"): Promise<Locator> {
  await showView(page, "Preview");
  const rail = page.getByTestId("customise-panel");
  const tab = rail.getByRole("tab", { name, exact: true });
  if ((await tab.getAttribute("aria-selected")) !== "true") await tab.click();
  await expect(tab).toHaveAttribute("aria-selected", "true");
  return rail;
}

/** Runs some checks on the Code tab, then goes back to the preview. */
export async function onCode(page: Page, check: (panel: Locator) => Promise<void>) {
  await showView(page, "Code");
  await check(page.getByTestId("code-panel"));
  await showView(page, "Preview");
}

/** Checks that the code has each of these texts. */
export const expectCode = (page: Page, ...texts: (string | RegExp)[]) =>
  onCode(page, async (panel) => {
    for (const text of texts) {
      await expect(panel.getByTestId("playground-code")).toContainText(text);
    }
  });

/** Picks a theme on the Style tab. */
export async function pickTheme(page: Page, name: string) {
  const rail = await showRail(page, "Style");
  await rail.getByRole("combobox", { name: "Theme" }).click();
  await page.getByRole("option", { name }).click();
}

/** Picks an option of one of the Style tab's rows, such as Mode or Direction. */
export async function pickStyle(page: Page, name: string) {
  const rail = await showRail(page, "Style");
  await rail.getByRole("radio", { name, exact: true }).click();
}

/** Picks a look on the Style tab. */
export async function pickLook(page: Page, name: string) {
  const rail = await showRail(page, "Style");
  await rail.getByRole("group", { name: "Look" }).getByRole("button", { name }).click();
}

/** Turns the Style tab's "Reduced motion" switch on or off. */
export async function toggleReducedMotion(page: Page) {
  const rail = await showRail(page, "Style");
  await rail.getByRole("switch", { name: "Reduced motion" }).click();
}

/** Opens the Preset select and picks a preset. */
export async function pickPreset(page: Page, name: string) {
  const rail = await showRail(page, "Props");
  await rail.getByRole("combobox", { name: "Preset" }).click();
  await page.getByRole("option", { name, exact: true }).click();
}
