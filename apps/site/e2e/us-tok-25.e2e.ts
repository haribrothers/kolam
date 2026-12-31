import { headerLinks, headerNav } from "../src/lib/site-nav";
import { pagePolicy } from "./support/policy";
import { expect, type Page, type Request, test } from "./support/test";

// Browse mode on the Type page: off on every visit, previews from Google only while it is on,
// a picked family installs from Fontsource. No other route ever asks Google for a font.

const google = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//;
const controls = (page: Page) => page.getByRole("complementary", { name: "Type controls" });

/** Every request to Google's font origins, answered with an empty stylesheet so tests stay offline. */
async function watchGoogle(page: Page): Promise<string[]> {
  const requests: string[] = [];
  page.on("request", (request: Request) => {
    if (google.test(request.url())) requests.push(request.url());
  });
  await page.route(google, (route) =>
    route.fulfill({ status: 200, contentType: "text/css", body: "/* preview */" }),
  );
  return requests;
}

async function open(page: Page) {
  await page.goto("/type");
  await expect(controls(page).getByRole("combobox", { name: "Named pairing" })).toBeEnabled();
  await page.waitForLoadState("networkidle");
}

test.describe("US-TOK-25 browse all Google Fonts on the Type page", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("starts off, says what it does, and asks Google for nothing", async ({ page }) => {
    const requests = await watchGoogle(page);
    await open(page);
    const toggle = controls(page).getByRole("switch", { name: "Browse all Google Fonts" });
    await expect(toggle).not.toBeChecked();
    await expect(controls(page)).toContainText(
      "Off: 40 curated fonts, served by this site. On: every Google family, previewed from Google's servers.",
    );
    await expect(page.getByTestId("google-browser")).toHaveCount(0);
    expect(requests).toEqual([]);
  });

  test("lists every Google family with filters once on, and previews from Google", async ({
    page,
  }) => {
    const requests = await watchGoogle(page);
    await open(page);
    await controls(page).getByRole("switch", { name: "Browse all Google Fonts" }).click();
    const browser = page.getByTestId("google-browser");
    await expect(browser).toContainText("These previews load from Google.");
    await expect(controls(page)).toContainText("On: previews load from Google.");
    const rows = browser.getByRole("list", { name: "Google Fonts families" }).getByRole("listitem");
    await expect(rows).toHaveCount(8);
    await expect(browser.getByRole("searchbox", { name: "Search Google Fonts" })).toBeVisible();
    for (const name of ["Category", "Script", "Sort"]) {
      await expect(browser.getByRole("combobox", { name })).toBeVisible();
    }
    await expect.poll(() => requests.length).toBeGreaterThan(0);
    expect(requests.every((url) => url.startsWith("https://fonts.googleapis.com/css2?"))).toBe(
      true,
    );

    await browser.getByRole("combobox", { name: "Script" }).click();
    await page.getByRole("option", { name: "Script: Devanagari" }).click();
    await expect(browser).toContainText(/families · \d+ with Devanagari/);
    await expect(rows.first()).toContainText("Devanagari");
    await expect(browser.getByRole("status")).toContainText(/Showing 8 of \d+/);
    await browser.getByRole("button", { name: "Show more" }).click();
    await expect(rows).toHaveCount(16);

    await browser.getByRole("searchbox", { name: "Search Google Fonts" }).fill("Rajdhani");
    await expect(rows).toHaveCount(1);
    const rajdhani = rows.first();
    await expect(rajdhani).toContainText("Sans · Devanagari, Latin");
    await expect(rajdhani).toContainText("@fontsource/rajdhani");
    await expect(rajdhani.getByRole("button", { name: "Code" })).toBeDisabled();
    await rajdhani.getByRole("button", { name: "Heading" }).click();
    await expect(rajdhani.getByRole("button", { name: "Heading" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(controls(page).getByTestId("heading-meta")).toHaveText(
      "Devanagari, Latin · picked from Google Fonts",
    );
    const apply = controls(page).getByRole("region", { name: "Apply" });
    await expect(apply.locator('[data-slot="copy-command"] code').first()).toHaveText(
      "npx kolamui theme set font=rajdhani/geist/geist-mono",
    );
    await expect(apply.getByTestId("installs")).toContainText("@fontsource/rajdhani");
  });

  test("is off again after a reload, and never stores the choice", async ({ page }) => {
    await watchGoogle(page);
    await open(page);
    await controls(page).getByRole("switch", { name: "Browse all Google Fonts" }).click();
    await expect(page.getByTestId("google-browser")).toBeVisible();
    expect(page.url()).not.toContain("browse");
    const stored = await page.evaluate(() =>
      JSON.stringify({ ...localStorage, ...sessionStorage }),
    );
    expect(stored).not.toMatch(/google|browse/i);
    await page.reload();
    await expect(
      controls(page).getByRole("switch", { name: "Browse all Google Fonts" }),
    ).not.toBeChecked();
    await expect(page.getByTestId("google-browser")).toHaveCount(0);
  });

  test("gives only /type a policy that allows Google's font origins", async ({ request }) => {
    const type = pagePolicy(await (await request.get("/type")).text());
    expect(type).toContain("style-src 'self' 'unsafe-inline' https://fonts.googleapis.com");
    expect(type).toContain("font-src 'self' data: https://fonts.gstatic.com");
    for (const path of ["/", "/looks", "/docs/typography"]) {
      const policy = pagePolicy(await (await request.get(path)).text());
      expect(policy, path).not.toMatch(/fonts\.(googleapis|gstatic)\.com/);
    }
  });
});

test.describe("US-TOK-25 no other route asks Google for fonts", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  const routes = [
    ...new Set([
      "/",
      ...headerLinks(headerNav(undefined, "staging"))
        .map((link) => link.href)
        .filter((href) => href.startsWith("/") && href !== "/type"),
      "/docs/typography",
      "/docs/installation",
      "/docs/components/button",
    ]),
  ];

  for (const path of routes) {
    test(`${path} requests nothing from fonts.googleapis.com or fonts.gstatic.com`, async ({
      page,
    }) => {
      const requests = await watchGoogle(page);
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      expect(requests).toEqual([]);
    });
  }
});
