import { expect, test } from "@playwright/test";

test.describe("US-SITE-34 terms, privacy policy and licence", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("renders each legal page with its title, last updated line and text", async ({ page }) => {
    for (const [path, title, text] of [
      ["/legal/terms", "Terms of use", "These terms cover the Kolam website"],
      ["/legal/privacy", "Privacy policy", "This policy covers the Kolam website"],
      ["/legal/licence", "Licence", "released under the MIT"],
    ] as const) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
      await expect(page.getByText(/^Last updated /)).toBeVisible();
      await expect(page.getByRole("main")).toContainText(text);
    }
  });

  test("shows the MIT licence with a link to the LICENSE file, and no Pro or Team terms", async ({
    page,
  }) => {
    await page.goto("/legal/licence");
    await expect(page.getByText("Last updated 5 December 2026")).toBeVisible();
    await expect(page.getByRole("main")).toContainText("Copyright (c) 2026 Kolam contributors");
    await expect(page.getByRole("main")).toContainText('THE SOFTWARE IS PROVIDED "AS IS"');
    await expect(
      page.getByRole("link", { name: "View the LICENSE file on GitHub" }),
    ).toHaveAttribute("href", "https://github.com/haribrothers/kolam/blob/main/LICENSE");
    await expect(page.getByRole("main")).not.toContainText(/\bPro\b|\bTeam\b/);
  });

  test("lists what the site and CLI collect, and that the site has no analytics", async ({
    page,
  }) => {
    await page.goto("/legal/privacy");
    const main = page.getByRole("main");
    await expect(main).toContainText("The site has no analytics");
    for (const field of ["command", "cliVersion", "durationMs", "exitCode", "anonymousId"]) {
      await expect(main.getByRole("cell", { name: field, exact: true })).toBeVisible();
    }
    // The Studio waitlist arrives with phase 5.
    await expect(main).not.toContainText("waitlist");
  });

  test("links Terms, Privacy and Licence from the footer", async ({ page }) => {
    await page.goto("/");
    const legal = page.getByRole("contentinfo").getByRole("navigation", { name: "Legal" });
    for (const [name, href] of [
      ["Terms", "/legal/terms"],
      ["Privacy", "/legal/privacy"],
      ["Licence", "/legal/licence"],
    ] as const) {
      await expect(legal.getByRole("link", { name })).toHaveAttribute("href", href);
    }
    await legal.getByRole("link", { name: "Privacy" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Privacy policy" })).toBeVisible();
  });

  test("lists the legal pages in their own sidebar with the current one marked", async ({
    page,
  }) => {
    await page.goto("/legal/privacy");
    const nav = page.getByRole("navigation", { name: "Legal pages" });
    await expect(nav.getByRole("link")).toHaveText([/Terms of use/, /Privacy policy/, /Licence/]);
    await expect(nav.getByRole("link", { name: /Privacy policy/ })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });
});
