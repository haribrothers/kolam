import { expect, type Page, test } from "@playwright/test";
import { emulatePlatform } from "./support/platform";

const repository = "https://github.com/haribrothers/kolam";

const header = (page: Page) => page.getByRole("banner");
const mainNav = (page: Page) => header(page).getByRole("navigation", { name: "Main" });

/** Stops the page's own scripts from loading, so only what runs before React is tested. */
async function withoutAppScripts(page: Page) {
  await page.route("**/_next/static/**/*.js", (route) => route.abort());
}

test.describe("US-SITE-07 site header and theme toggle", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("shows the logo, the shipped sections, search, GitHub and the theme toggle", async ({
    page,
  }) => {
    await page.goto("/docs/installation");
    await expect(header(page).getByRole("link", { name: "kolam", exact: true })).toHaveAttribute(
      "href",
      "/",
    );
    // Staging shows Icons, Motion, Effects and Looks before phase 3 ships.
    await expect(mainNav(page).getByRole("link")).toHaveText([
      "Docs",
      "Components",
      "Icons",
      "Motion",
      "Effects",
      "Themes",
      "Looks",
    ]);
    await expect(mainNav(page).getByRole("link", { name: "Motion" })).toHaveAttribute(
      "href",
      "/motion",
    );
    await expect(mainNav(page).getByRole("link", { name: "Effects" })).toHaveAttribute(
      "href",
      "/effects",
    );
    await expect(mainNav(page).getByRole("link", { name: "Looks" })).toHaveAttribute(
      "href",
      "/looks",
    );
    const search = header(page).getByRole("button", { name: /^Search docs/ });
    await expect(search).toBeVisible();
    await expect(search.locator("kbd[data-slot=kbd]")).toBeVisible();
    await expect(header(page).getByRole("link", { name: "Star Kolam on GitHub" })).toBeVisible();
    await expect(header(page).getByRole("button", { name: "Dark mode" })).toBeVisible();
  });

  test("hides Blocks, Templates, Studio, Pricing and Open Studio until their phases ship", async ({
    page,
  }) => {
    for (const path of ["/", "/docs", "/legal/terms"]) {
      await page.goto(path);
      for (const name of ["Blocks", "Templates", "Studio", "Pricing", "Open Studio"]) {
        await expect(header(page).getByRole("link", { name, exact: true })).toHaveCount(0);
      }
    }
  });

  test("marks the current section with aria-current", async ({ page }) => {
    await page.goto("/docs/installation");
    await expect(mainNav(page).getByRole("link", { name: "Docs" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(mainNav(page).getByRole("link", { name: "Components" })).not.toHaveAttribute(
      "aria-current",
    );
    await page.goto("/");
    await expect(mainNav(page).locator("[aria-current]")).toHaveCount(0);
  });

  test("marks Motion on the preset gallery and pages, Effects on the effects pages and Docs on the motion docs", async ({
    page,
  }) => {
    for (const [path, name] of [
      ["/motion", "Motion"],
      ["/motion/fade-up", "Motion"],
      ["/effects", "Effects"],
      ["/effects/marquee", "Effects"],
      ["/docs/motion", "Docs"],
      ["/looks", "Looks"],
      ["/docs/looks", "Docs"],
    ] as const) {
      await page.goto(path);
      await expect(mainNav(page).getByRole("link", { name, exact: true }), path).toHaveAttribute(
        "aria-current",
        "page",
      );
      await expect(mainNav(page).locator("[aria-current]"), path).toHaveCount(1);
    }
  });

  test("opens the preset gallery from Motion and the effects gallery from Effects", async ({
    page,
  }) => {
    await page.goto("/docs/installation");
    await mainNav(page).getByRole("link", { name: "Motion" }).click();
    await expect(page).toHaveURL(/\/motion$/);
    await mainNav(page).getByRole("link", { name: "Effects" }).click();
    await expect(page).toHaveURL(/\/effects$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Effects");
  });

  test("switches between light and dark and keeps the choice", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/docs");
    const toggle = header(page).getByRole("button", { name: "Dark mode" });
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    await toggle.click();
    await expect(page.locator("html")).toHaveAttribute("data-mode", "dark");
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    expect(await page.evaluate(() => localStorage.getItem("kolam-site-theme"))).toBe("dark");
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-mode", "dark");
    await toggle.click();
    await expect(page.locator("html")).toHaveAttribute("data-mode", "light");
    expect(await page.evaluate(() => localStorage.getItem("kolam-site-theme"))).toBe("light");
  });

  test("applies a stored choice before the app's scripts run, so it never flashes", async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/docs");
    await page.evaluate(() => localStorage.setItem("kolam-site-theme", "dark"));
    await withoutAppScripts(page);
    await page.goto("/docs");
    await expect(page.locator("html")).toHaveAttribute("data-mode", "dark");
    const background = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(background).toBe("rgb(15, 15, 17)");
  });

  test("follows the system setting on a first visit, with no flash", async ({ page }) => {
    await withoutAppScripts(page);
    for (const [scheme, colour] of [
      ["dark", "rgb(15, 15, 17)"],
      ["light", "rgb(255, 255, 255)"],
    ] as const) {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto("/docs");
      await expect(page.locator("html")).not.toHaveAttribute("data-mode", /.+/);
      expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe(
        colour,
      );
    }
  });

  test("opens the docs search from the field and from the keyboard shortcut", async ({ page }) => {
    await page.goto("/docs");
    await header(page)
      .getByRole("button", { name: /^Search docs/ })
      .click();
    const dialog = page.getByRole("dialog", { name: "Search docs" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("combobox", { name: /^Search docs/ })).toBeFocused();
    await dialog.getByRole("combobox").fill("installation");
    await expect(dialog.getByRole("option", { name: /Installation/ }).first()).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await page.keyboard.press("ControlOrMeta+k");
    await expect(dialog).toBeVisible();
  });

  test("shows ⌘K on a Mac and Ctrl K elsewhere", async ({ browser }) => {
    for (const [platform, key] of [
      ["MacIntel", "⌘"],
      ["Win32", "Ctrl"],
    ] as const) {
      const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
      await emulatePlatform(page, platform);
      await page.goto("/docs");
      await expect(header(page).getByRole("button", { name: /^Search docs/ })).toContainText(key);
      await page.close();
    }
  });

  test("names the GitHub link and opens the repository", async ({ page }) => {
    await page.goto("/");
    const github = header(page).getByRole("link", { name: "Star Kolam on GitHub" });
    await expect(github).toHaveAttribute("href", repository);
    await expect(github).toContainText("Star on GitHub");
    await github.focus();
    await expect(github).toBeFocused();
  });

  test("fits every section on a tablet: the search field keeps its icon, shortcut and name", async ({
    page,
  }) => {
    for (const width of [768, 800, 900, 1023]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/docs/installation");
      await expect(mainNav(page).getByRole("link")).toHaveCount(7);
      const search = header(page).getByRole("button", { name: /^Search docs/ });
      await expect(search).toBeVisible();
      await expect(search.locator("kbd[data-slot=kbd]")).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `${width} px`).toBeLessThanOrEqual(0);
    }
  });

  test("shrinks the GitHub link to its icon below 1024 px, with the same name", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 900, height: 800 });
    await page.goto("/");
    const github = header(page).getByRole("link", { name: "Star Kolam on GitHub" });
    await expect(github).toBeVisible();
    await expect(github.getByText("Star on GitHub")).toBeHidden();
    await expect(github.locator("svg")).toBeVisible();
  });

  test("loads no analytics, tracking or third-party script and sets no cookie", async ({
    page,
    context,
    baseURL,
  }) => {
    const origin = new URL(baseURL ?? "http://localhost").origin;
    const elsewhere: string[] = [];
    page.on("request", (request) => {
      const url = new URL(request.url());
      if (url.protocol.startsWith("http") && url.origin !== origin) elsewhere.push(request.url());
    });
    for (const path of ["/", "/docs", "/docs/installation", "/legal/privacy", "/no-such-page"]) {
      await page.goto(path);
      await page.waitForLoadState("load");
      await page.waitForTimeout(500);
      const scripts = await page
        .locator("script[src]")
        .evaluateAll((nodes) => nodes.map((node) => (node as HTMLScriptElement).src));
      for (const src of scripts) expect(new URL(src).origin).toBe(origin);
    }
    expect(elsewhere).toEqual([]);
    expect(await context.cookies()).toEqual([]);
  });
});
