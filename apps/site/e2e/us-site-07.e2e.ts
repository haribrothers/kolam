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

  test("shows the logo, the shipped items and menus, search, GitHub and the theme toggle", async ({
    page,
  }) => {
    await page.goto("/docs/installation");
    await expect(header(page).getByRole("link", { name: "kolam", exact: true })).toHaveAttribute(
      "href",
      "/",
    );
    // Staging shows Data, Animation, Styling, Graphics and Blocks before their phases ship. Blocks
    // is a link until Templates joins it in a Patterns menu; Studio and Pricing wait too.
    await expect(mainNav(page).getByRole("link")).toHaveText(["Docs", "Components", "Blocks"]);
    await expect(mainNav(page).getByRole("button")).toHaveText([
      "Data",
      "Animation",
      "Styling",
      "Graphics",
    ]);
    const search = header(page).getByRole("button", { name: /^Search/ });
    await expect(search).toBeVisible();
    await expect(search.locator("kbd[data-slot=kbd]")).toBeVisible();
    await expect(header(page).getByRole("link", { name: "Star Kolam on GitHub" })).toBeVisible();
    await expect(header(page).getByRole("button", { name: "Dark mode" })).toBeVisible();
  });

  test("opens a menu of the group's pages, each with its icon and a one-line description", async ({
    page,
  }) => {
    await page.goto("/docs/installation");
    await mainNav(page).getByRole("button", { name: "Graphics" }).click();
    const panel = page.getByRole("link", { name: /^Icons/ });
    await expect(panel).toBeVisible();
    for (const [name, description, href] of [
      ["Icons", "One set of names in any icon pack.", "/icons"],
      ["Illustrations", "Spot pictures for empty, error and success states.", "/illustrations"],
      ["Avatars", "Generated avatars for people without photos.", "/avatars"],
    ] as const) {
      const link = page.getByRole("link", { name: new RegExp(`^${name}`) });
      await expect(link).toHaveAttribute("href", href);
      await expect(link).toContainText(description);
      await expect(link.locator("svg")).toBeVisible();
    }
  });

  test("opens the Data menu after Components with Tables and Charts, each described", async ({
    page,
  }) => {
    await page.goto("/docs/installation");
    await mainNav(page).getByRole("button", { name: "Data" }).click();
    for (const [name, description, href] of [
      ["Tables", "Live data table examples: sort, filter, pin, group and edit.", "/data/tables"],
      ["Charts", "Area, bar, line, donut, radar and radial charts by type.", "/data/charts"],
    ] as const) {
      const link = page.getByRole("link", { name: new RegExp(`^${name}`) });
      await expect(link).toHaveAttribute("href", href);
      await expect(link).toContainText(description);
      await expect(link.locator("svg")).toBeVisible();
    }
    // Type sits in Styling, after Looks.
    await page.keyboard.press("Escape");
    await mainNav(page).getByRole("button", { name: "Styling" }).click();
    const type = page.getByRole("link", { name: /^Type/ });
    await expect(type).toHaveAttribute("href", "/type");
    await expect(type).toContainText("Heading, body and code fonts from 40 open fonts.");
  });

  test("opens a menu with Enter, moves through it with the arrow keys and closes it with Esc", async ({
    page,
  }) => {
    await page.goto("/docs/installation");
    const trigger = mainNav(page).getByRole("button", { name: "Graphics" });
    await trigger.focus();
    await page.keyboard.press("Enter");
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("ArrowDown");
    await expect(page.getByRole("link", { name: /^Icons/ })).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(page.getByRole("link", { name: /^Illustrations/ })).toBeFocused();
    await page.keyboard.press("ArrowUp");
    await expect(page.getByRole("link", { name: /^Icons/ })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await expect(trigger).toBeFocused();
    await page.keyboard.press(" ");
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
  });

  test("hides Templates, Studio, Pricing and Open Studio until their phases ship", async ({
    page,
  }) => {
    for (const path of ["/", "/docs", "/legal/terms"]) {
      await page.goto(path);
      for (const name of ["Templates", "Studio", "Pricing", "Open Studio"]) {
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

  test("marks the group on any of its pages, and the page itself inside the menu", async ({
    page,
  }) => {
    for (const [path, group] of [
      ["/data/tables", "Data"],
      ["/motion", "Animation"],
      ["/motion/fade-up", "Animation"],
      ["/effects", "Animation"],
      ["/effects/marquee", "Animation"],
      ["/backgrounds", "Animation"],
      ["/backgrounds/pulli-field", "Animation"],
      ["/interactions", "Animation"],
      ["/interactions/ripple", "Animation"],
      ["/themes", "Styling"],
      ["/looks", "Styling"],
      ["/type", "Styling"],
      ["/icons", "Graphics"],
      ["/avatars", "Graphics"],
    ] as const) {
      await page.goto(path);
      await expect(mainNav(page).getByRole("button", { name: group }), path).toHaveAttribute(
        "data-current",
      );
      await expect(mainNav(page).locator("[data-current]"), path).toHaveCount(1);
      await expect(mainNav(page).locator("[aria-current]"), path).toHaveCount(0);
    }
    await page.goto("/illustrations");
    await mainNav(page).getByRole("button", { name: "Graphics" }).click();
    await expect(page.getByRole("link", { name: /^Illustrations/ })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(page.getByRole("link", { name: /^Icons/ })).not.toHaveAttribute("aria-current");
    for (const path of ["/docs/motion", "/docs/looks", "/docs/typography"]) {
      await page.goto(path);
      await expect(mainNav(page).getByRole("link", { name: "Docs" }), path).toHaveAttribute(
        "aria-current",
        "page",
      );
    }
  });

  test("opens the preset gallery from Animation, then the effects gallery from its section tab", async ({
    page,
  }) => {
    await page.goto("/docs/installation");
    await mainNav(page).getByRole("button", { name: "Animation" }).click();
    await page.getByRole("link", { name: /^Motion Presets for/ }).click();
    await expect(page).toHaveURL(/\/motion$/);
    // The menu closes on the new page; the section tabs move to the group's other pages.
    await expect(page.getByRole("link", { name: /^Effects Text, card/ })).toHaveCount(0);
    await page.getByRole("tab", { name: "Effects" }).click();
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
      .getByRole("button", { name: /^Search/ })
      .click();
    const dialog = page.getByRole("dialog", { name: "Search Kolam" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("combobox", { name: "Search Kolam" })).toBeFocused();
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
      await expect(header(page).getByRole("button", { name: /^Search/ })).toContainText(key);
      await page.close();
    }
  });

  test("names the GitHub icon link and opens the repository", async ({ page }) => {
    await page.goto("/");
    const github = header(page).getByRole("link", { name: "Star Kolam on GitHub" });
    await expect(github).toHaveAttribute("href", repository);
    await expect(github).toHaveText("");
    await expect(github.locator("svg")).toBeVisible();
    await github.focus();
    await expect(github).toBeFocused();
  });

  test("on a tablet keeps the first items and the Preview chip, and moves the rest into the menu button", async ({
    page,
  }) => {
    for (const width of [768, 800, 900, 1023]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/docs/installation");
      await expect(mainNav(page).getByRole("link")).toHaveText(["Docs", "Components"]);
      // Five items fit the row; Graphics moves into the menu button.
      await expect(mainNav(page).getByRole("button").filter({ visible: true })).toHaveText([
        "Data",
        "Animation",
        "Styling",
      ]);
      await expect(header(page).getByRole("link", { name: /^Preview/ })).toBeVisible();
      // Search shrinks to an icon; GitHub and the theme toggle move into the menu button.
      await expect(header(page).getByRole("button", { name: "Search", exact: true })).toBeVisible();
      await expect(header(page).getByRole("link", { name: "Star Kolam on GitHub" })).toBeHidden();
      await expect(header(page).getByRole("button", { name: "Open menu" })).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `${width} px`).toBeLessThanOrEqual(0);
    }
    await header(page).getByRole("button", { name: "Open menu" }).click();
    const sheet = page.getByRole("dialog", { name: "Menu" });
    await expect(sheet.getByRole("link", { name: "Star Kolam on GitHub" })).toBeVisible();
    await expect(sheet.getByRole("button", { name: "Dark mode" })).toBeVisible();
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
