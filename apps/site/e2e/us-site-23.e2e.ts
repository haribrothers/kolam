import { expect, test } from "./support/test";

test.describe("US-SITE-23 Follow releases by RSS", () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test("links the feed from the RSS button", async ({ page }) => {
    await page.goto("/changelog");
    const rss = page.getByRole("main").getByRole("link", { name: "RSS", exact: true });
    await expect(rss).toHaveAttribute("href", "/changelog/rss.xml");
    await expect(rss.locator("svg")).toBeVisible();
  });

  test("serves a valid RSS 2.0 feed with an item for each release", async ({ request }) => {
    const response = await request.get("/changelog/rss.xml");
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toMatch(/^application\/rss\+xml/);
    const feed = await response.text();
    expect(feed).toMatch(/^<\?xml version="1\.0" encoding="UTF-8"\?>\n<rss version="2\.0"/);
    expect(feed).toContain("<title>Kolam changelog</title>");
    expect(feed).toContain("<link>https://staging.kolamui.com/changelog</link>");
    expect(feed).toContain("<description>");
    expect((feed.match(/<item>/g) ?? []).length).toBeGreaterThan(0);
    expect(feed).toContain("0.2.0");
    expect(feed.trimEnd().endsWith("</rss>")).toBe(true);
  });

  test("parses as XML in a browser", async ({ page, request }) => {
    const feed = await (await request.get("/changelog/rss.xml")).text();
    await page.goto("/changelog");
    const parsed = await page.evaluate((xml) => {
      const doc = new DOMParser().parseFromString(xml, "application/xml");
      return {
        error: doc.querySelector("parsererror")?.textContent ?? null,
        root: doc.documentElement.nodeName,
        version: doc.documentElement.getAttribute("version"),
        channels: doc.querySelectorAll("rss > channel").length,
      };
    }, feed);
    expect(parsed).toEqual({ error: null, root: "rss", version: "2.0", channels: 1 });
  });

  test("points feed readers at the feed from the page's head", async ({ page }) => {
    await page.goto("/changelog");
    const link = page.locator('head link[rel="alternate"][type="application/rss+xml"]');
    await expect(link).toHaveCount(1);
    await expect(link).toHaveAttribute("href", "https://staging.kolamui.com/changelog/rss.xml");
  });

  test("links the repository's Releases page", async ({ page }) => {
    await page.goto("/changelog");
    const releases = page.getByRole("link", { name: "GitHub releases (opens GitHub)" });
    await expect(releases).toHaveAttribute(
      "href",
      "https://github.com/haribrothers/kolam/releases",
    );
    await expect(releases.locator("svg")).toBeVisible();
  });

  test("has no email form and offers no release emails", async ({ page, request }) => {
    for (const path of ["/changelog", "/system/changelog-states"]) {
      await page.goto(path);
      const main = page.getByRole("main");
      await expect(main.locator("form")).toHaveCount(0);
      await expect(main.locator("input")).toHaveCount(0);
      await expect(main).not.toContainText(/email/i);
    }
    const response = await request.post("/api/release-emails", { data: { email: "a@b.example" } });
    // The site is only files, so it takes nothing in.
    expect(response.status()).toBe(405);
  });
});
