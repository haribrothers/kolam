import { expect, type Page } from "@playwright/test";

export const showcaseLooks = [
  ["flat", "Flat"],
  ["glass", "Glass"],
  ["brutal", "Brutal"],
  ["material", "Material-style"],
  ["enterprise", "Enterprise-sharp"],
] as const;

/**
 * Opens the looks showcase, with an optional query such as `?look=brutal`, and returns its parts.
 * It opens the folded rail sections too, unless `open` is false.
 */
export async function openLooksShowcase(page: Page, query = "", { open = true } = {}) {
  await page.goto(`/looks${query}`);
  const rail = page.getByRole("complementary", { name: "Controls" });
  const stage = page.getByTestId("looks-stage");
  if (!query) {
    await expect(stage).toBeVisible();
    await expect(stage.locator("[data-slot=dropdown-menu-popup]")).toBeVisible();
  }
  // Scene and Effects start folded so the rail fits a short window; the tests use every control.
  // A link that sets a background, popup or photo opens Scene itself once the page hydrates, so a
  // click can land just before that and fold it again: retry until the section stays open.
  const openSection = async (name: "Look" | "Scene" | "Effects") => {
    const trigger = rail.getByRole("button", { name, exact: true });
    await expect(async () => {
      if ((await trigger.getAttribute("aria-expanded")) !== "true") await trigger.click();
      await expect(trigger).toHaveAttribute("aria-expanded", "true", { timeout: 2_000 });
    }).toPass({ timeout: 15_000 });
  };
  if (open) {
    await openSection("Scene");
    await openSection("Effects");
  }
  const radio = (group: string, name: string) =>
    rail.getByRole("radiogroup", { name: group }).getByRole("radio", { name, exact: true });
  const toggle = (group: string, name: string) =>
    rail.getByRole("group", { name: group }).getByRole("button", { name, exact: true });
  return {
    rail,
    stage,
    openSection,
    tokens: page.getByTestId("looks-tokens"),
    compare: page.getByTestId("looks-compare"),
    radio,
    toggle,
    pickLook: (name: string) => toggle("Look", name).click(),
    pickMode: (name: "Light" | "Dark" | "High contrast") => radio("Mode", name).click(),
    pickPopup: (name: string) => toggle("Popup", name).click(),
    pickBackground: (name: string) => toggle("Background", name).click(),
    view: (name: "Screen" | "Compare") => radio("View", name).click(),
    slider: (name: string) => rail.getByRole("slider", { name, exact: true }),
  };
}
