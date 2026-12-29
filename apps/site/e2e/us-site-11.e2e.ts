import { expect, type Page, test } from "./support/test";

const sidebar = (page: Page) => page.getByRole("navigation", { name: "Docs" });
const toc = (page: Page) => page.getByRole("navigation", { name: "On this page" }).last();

test.describe("US-SITE-11 docs shell", () => {
  test.describe("at 1280 px", () => {
    test.use({ viewport: { width: 1280, height: 800 } });

    test("shows the sidebar, breadcrumb, title and On this page", async ({ page }) => {
      await page.goto("/docs/installation");
      await expect(sidebar(page)).toBeVisible();
      const groups = sidebar(page).getByRole("group");
      await expect(groups.first()).toContainText(/getting started/i);
      await expect(groups.last()).toContainText(/components/i);
      await expect(page.getByRole("navigation", { name: "Breadcrumb" })).toHaveText(
        /Docs\s*Getting started/,
      );
      await expect(page.getByRole("heading", { level: 1, name: "Installation" })).toBeVisible();
      const outline = page.getByRole("navigation", { name: "On this page" }).last();
      await expect(outline).toBeVisible();
      await expect(outline.getByRole("link")).toHaveText([
        "1. Create a project",
        "2. Run init",
        "3. Add a component",
        "4. Use it",
      ]);
    });

    test("lists the pages of each group in sidebar order, and All components", async ({ page }) => {
      await page.goto("/docs");
      const getting = sidebar(page).getByRole("group").first();
      await expect(getting.getByRole("link").first()).toHaveText(/^Introduction/);
      // Pages follow meta.json's order, so a page added later keeps its planned place.
      const links = (await getting.getByRole("link").allTextContents()).map((text) =>
        text.replace(/\s*Preview$/, ""),
      );
      expect(links.slice(0, 2)).toEqual(["Introduction", "Installation"]);
      if (links.includes("Theming and tokens")) {
        expect(links.indexOf("Theming and tokens")).toBeGreaterThan(1);
      }
      const components = sidebar(page).getByRole("group").last();
      await expect(components.getByRole("link", { name: "All components" })).toHaveAttribute(
        "href",
        "/docs/components",
      );
    });

    test("marks the current page in the sidebar", async ({ page }) => {
      await page.goto("/docs/installation");
      await expect(sidebar(page).getByRole("link", { name: "Installation" })).toHaveAttribute(
        "aria-current",
        "page",
      );
      await expect(sidebar(page).getByRole("link", { name: "Introduction" })).not.toHaveAttribute(
        "aria-current",
      );
    });

    test("highlights the heading in view and jumps to a heading with the URL hash", async ({
      page,
    }) => {
      await page.goto("/docs/installation");
      await page
        .getByRole("heading", { name: "3. Add a component" })
        .evaluate((heading) =>
          window.scrollTo(0, heading.getBoundingClientRect().top + scrollY - 120),
        );
      await expect(toc(page).getByRole("link", { name: "3. Add a component" })).toHaveAttribute(
        "data-active",
        "true",
      );
      await page.evaluate(() => window.scrollTo(0, 0));
      await toc(page).getByRole("link", { name: "4. Use it" }).click();
      await expect(page).toHaveURL(/#4-use-it$/);
      await expect(page.getByRole("heading", { name: "4. Use it" })).toBeInViewport();
      await expect(toc(page).getByRole("link", { name: "4. Use it" })).toHaveAttribute(
        "data-active",
        "true",
      );
    });

    test("links the previous and next pages in sidebar order", async ({ page }) => {
      await page.goto("/docs/installation");
      const pager = page.getByRole("navigation", { name: "Previous and next pages" });
      const previous = pager.getByRole("link", { name: "Introduction" });
      await expect(previous).toHaveAttribute("href", "/docs");
      await expect(pager).toContainText("Previous");
      await page.goto("/docs");
      const next = page
        .getByRole("navigation", { name: "Previous and next pages" })
        .getByRole("link", { name: "Installation" });
      await expect(next).toHaveAttribute("href", "/docs/installation");
      await expect(page.getByRole("navigation", { name: "Previous and next pages" })).toContainText(
        "Next",
      );
    });

    test("opens the Introduction with its lead and four cards", async ({ page }) => {
      await page.goto("/docs");
      await expect(page.getByRole("heading", { level: 1, name: "Introduction" })).toBeVisible();
      await expect(
        page.getByText(
          "Kolam is a React UI kit you copy into your app as source, theme once and keep up to date without losing your edits.",
        ),
      ).toBeVisible();
      const cards = page.getByRole("article").locator("[data-slot=card]");
      await expect(cards).toHaveCount(4);
      for (const [name, href] of [
        ["Installation", "/docs/installation"],
        ["Theming & tokens", "/docs/theming"],
        ["CLI", "/docs/cli"],
        ["AI & MCP", "/docs/ai-mcp"],
      ] as const) {
        await expect(
          page.getByRole("article").getByRole("link", { name, exact: true }),
        ).toHaveAttribute("href", href);
      }
    });

    test("keeps the content column at most 720 px wide", async ({ page }) => {
      await page.setViewportSize({ width: 1600, height: 900 });
      await page.goto("/docs/installation");
      const box = await page.getByRole("main").boundingBox();
      expect(box?.width).toBeLessThanOrEqual(720);
    });
  });

  test.describe("below 1024 px", () => {
    test.use({ viewport: { width: 900, height: 900 } });

    test("moves the sidebar into the Docs menu sheet", async ({ page }) => {
      await page.goto("/docs/installation");
      await expect(page.getByRole("navigation", { name: "Docs" })).toBeHidden();
      await page.getByRole("button", { name: "Docs menu" }).click();
      const sheet = page.getByRole("dialog", { name: "Docs" });
      await expect(sheet).toBeVisible();
      await expect(sheet.getByRole("link", { name: "Installation" })).toHaveAttribute(
        "aria-current",
        "page",
      );
      await sheet.getByRole("link", { name: "Introduction" }).click();
      await expect(page).toHaveURL(/\/docs$/);
    });

    test("turns On this page into a collapsible above the content", async ({ page }) => {
      await page.goto("/docs/installation");
      const outline = page.getByRole("navigation", { name: "On this page" }).first();
      const trigger = outline.getByRole("button", { name: "On this page" });
      await expect(trigger).toHaveAttribute("aria-expanded", "false");
      await expect(outline.getByRole("link", { name: "2. Run init" })).toBeHidden();
      await trigger.click();
      await expect(outline.getByRole("link", { name: "2. Run init" })).toBeVisible();
      const outlineBox = await outline.boundingBox();
      const headingBox = await page
        .getByRole("heading", { name: "1. Create a project" })
        .boundingBox();
      expect(outlineBox?.y ?? 0).toBeLessThan(headingBox?.y ?? 0);
    });
  });
});
