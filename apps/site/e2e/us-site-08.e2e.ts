import { expect, type Page, test } from "@playwright/test";

const footer = (page: Page) => page.getByRole("contentinfo");
const column = (page: Page, name: string) => footer(page).getByRole("navigation", { name });

test.describe("US-SITE-08 site footer", () => {
  test.describe("on desktop", () => {
    test.use({ viewport: { width: 1280, height: 800 } });

    test("shows kolam, the licence line, three columns and the legal row", async ({ page }) => {
      await page.goto("/");
      await expect(footer(page).getByText("kolam", { exact: true })).toBeVisible();
      await expect(
        footer(page).getByText("Open source under the MIT licence. Built in the open on GitHub."),
      ).toBeVisible();
      await expect(column(page, "Product").getByRole("link")).toHaveText(["Components"]);
      await expect(column(page, "Resources").getByRole("link")).toHaveText([
        "Docs",
        "Changelog",
        "Roadmap",
        "llms.txt",
      ]);
      await expect(column(page, "Community").getByRole("link")).toHaveText([/GitHub/]);
      await expect(column(page, "Legal").getByRole("link")).toHaveText([
        "Terms",
        "Privacy",
        "Licence",
      ]);
    });

    test("hides Blocks, Studio, Pricing, Marketplace and Showcase until they ship", async ({
      page,
    }) => {
      await page.goto("/");
      for (const name of ["Blocks", "Studio", "Pricing", "Marketplace", "Showcase"]) {
        await expect(footer(page).getByRole("link", { name, exact: true })).toHaveCount(0);
      }
    });

    test("is the same footer on every site page, the 404 page included", async ({ page }) => {
      const texts: string[] = [];
      for (const path of ["/", "/docs", "/docs/installation", "/legal/terms", "/no-such-page"]) {
        await page.goto(path);
        await expect(footer(page)).toHaveCount(1);
        texts.push((await footer(page).textContent()) ?? "");
      }
      expect(new Set(texts).size).toBe(1);
    });

    test("opens GitHub in the same tab and says so to screen readers", async ({ page }) => {
      await page.goto("/");
      const github = column(page, "Community").getByRole("link", { name: "GitHub (opens GitHub)" });
      await expect(github).toHaveAttribute("href", "https://github.com/haribrothers/kolam");
      await expect(github).not.toHaveAttribute("target", /.+/);
      await expect(github.locator("svg")).toBeVisible();
    });

    test("links llms.txt, which opens as plain text", async ({ page, request }) => {
      await page.goto("/");
      await expect(
        column(page, "Resources").getByRole("link", { name: "llms.txt" }),
      ).toHaveAttribute("href", "/llms.txt");
      const response = await request.get("/llms.txt");
      expect(response.status()).toBe(200);
      expect(response.headers()["content-type"]).toMatch(/^text\/plain/);
      expect(await response.text()).toMatch(/^# Kolam\n/);
    });
  });

  test.describe("on a phone", () => {
    test.use({ viewport: { width: 390, height: 844 } });

    test("shows one row of links, the licence line and the legal row", async ({ page }) => {
      await page.goto("/");
      await expect(
        footer(page).getByRole("navigation", { name: "Footer" }).getByRole("link"),
      ).toHaveText(["Docs", /GitHub/, "Changelog"]);
      await expect(
        footer(page).getByText("Open source under the MIT licence.", { exact: true }),
      ).toBeVisible();
      await expect(column(page, "Legal").getByRole("link")).toHaveText([
        "Terms",
        "Privacy",
        "Licence",
      ]);
      await expect(column(page, "Product")).toBeHidden();
    });
  });
});
