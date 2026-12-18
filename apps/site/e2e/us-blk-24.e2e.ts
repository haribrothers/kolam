import { expect, test } from "@playwright/test";
import { isDark, openBlock, place } from "./support/block-preview";

test.describe("US-BLK-24 Split sign-in form", () => {
  test("puts the dark brand panel beside the form from 1024 px and hides it below", async ({
    page,
  }) => {
    const block = await openBlock(page, "sign-in-01", { width: 1024 });
    const panel = block.locator("[data-slot=sign-in-01-brand]");
    const heading = block.getByRole("heading", { name: "Welcome back" });
    await expect(panel).toBeVisible();
    expect(await isDark(panel)).toBe(true);
    expect((await place(panel)).right).toBeLessThanOrEqual((await place(heading)).x);
    for (const width of [1023, 390]) {
      await page.setViewportSize({ width, height: 900 });
      await expect(panel, `${width} px`).toBeHidden();
      await expect(heading).toBeVisible();
    }
  });

  test("works by keyboard in the gallery's sandbox, through its waiting and error states", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/blocks/authentication");
    const form = page.locator('[data-block="sign-in-01"]').frameLocator("iframe");
    await expect(form.locator("main[data-ready]")).toBeVisible();
    const email = form.getByRole("textbox", { name: "Work email" });
    const signIn = form.getByRole("button", { name: "Sign in" });
    await signIn.click();
    await expect(email).toBeFocused();
    await expect(form.getByText("Enter your work email.")).toBeVisible();
    await page.keyboard.type("ana@northwindlabs.example");
    await page.keyboard.press("Tab");
    await expect(form.getByRole("textbox", { name: "Password" })).toBeFocused();
    await page.keyboard.type("kolam-lotus-9");
    await page.keyboard.press("Enter");
    await expect(signIn).toHaveAttribute("aria-disabled", "true");
    await expect(signIn.locator("[data-slot=spinner]")).toBeVisible();
    await expect(form.getByRole("main").getByRole("alert")).toHaveText(
      /That email and password don’t match. Try again or reset your password./,
    );
    await expect(signIn).not.toHaveAttribute("aria-disabled");
    await expect(page).toHaveURL("/blocks/authentication");
  });
});
