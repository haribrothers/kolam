import { expect, test } from "./support/test";

const form = "https://github.com/haribrothers/kolam/issues/new?template=showcase.yml";

test.describe("US-SITE-28 Submit a site for the showcase", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("opens the GitHub issue form in a new tab from Submit your site", async ({ page }) => {
    await page.goto("/showcase");
    const submit = page
      .getByRole("main")
      .locator("header")
      .getByRole("link", { name: "Submit your site (opens in a new tab)" });
    await expect(submit).toHaveCount(1);
    await expect(submit).toHaveAttribute("href", form);
    await expect(submit).toHaveAttribute("target", "_blank");
    await expect(submit).toHaveAttribute("rel", /noopener/);
  });

  test("puts the button at the top right on a wide screen", async ({ page }) => {
    await page.goto("/system/showcase-states");
    const submit = page.getByRole("link", { name: /Submit your site/ });
    await expect(submit).toHaveCount(1);
    const button = await submit.boundingBox();
    const title = await page.getByRole("heading", { level: 1 }).boundingBox();
    expect(button?.x ?? 0).toBeGreaterThan((title?.x ?? 0) + (title?.width ?? 0));
    expect((button?.x ?? 0) + (button?.width ?? 0)).toBeGreaterThan(1440 / 2);
  });

  test("has no form of its own, so the site stores nothing about the submitter", async ({
    page,
    request,
  }) => {
    for (const path of ["/showcase", "/system/showcase-states"]) {
      await page.goto(path);
      await expect(page.getByRole("main").locator("form, input, textarea, select")).toHaveCount(0);
    }
    // The site is only files, so it takes nothing in.
    for (const path of ["/api/showcase", "/showcase/submit"]) {
      expect((await request.post(path, { data: { name: "x" } })).status()).toBe(405);
    }
  });

  test("works by keyboard", async ({ page, context }) => {
    // The form itself is GitHub's; the test only needs to see where the tab goes.
    await context.route("https://github.com/**", (route) =>
      route.fulfill({ contentType: "text/html", body: "<title>form</title>" }),
    );
    await page.goto("/showcase");
    await page
      .getByRole("main")
      .getByRole("link", { name: /Submit your site/ })
      .first()
      .focus();
    await expect(
      page
        .getByRole("main")
        .getByRole("link", { name: /Submit your site/ })
        .first(),
    ).toBeFocused();
    const [popup] = await Promise.all([page.waitForEvent("popup"), page.keyboard.press("Enter")]);
    await popup.waitForLoadState();
    expect(popup.url()).toBe(form);
    await popup.close();
  });
});
