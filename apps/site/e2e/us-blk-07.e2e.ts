import { expect, type Frame, type Page, test } from "@playwright/test";

const url = "/blocks/hero-sections/hero-02";
const select = (page: Page) => page.getByRole("combobox", { name: "Preview theme" });
const stage = (page: Page) => page.locator("[data-slot=block-stage]");
const live = (page: Page) => stage(page).frameLocator("iframe").getByRole("main");

async function pick(page: Page, label: string) {
  // A click before the page is interactive does nothing, so it is repeated until it takes.
  await expect(async () => {
    await select(page).click({ timeout: 1000 });
    await page.getByRole("option", { name: label }).click({ timeout: 1000 });
    await expect(select(page)).toHaveText(label, { timeout: 500 });
  }).toPass();
}

/** The page's own value of a token, and the mode it is in. */
const look = (page: Page) =>
  live(page).evaluate((main) => {
    const probe = document.createElement("i");
    probe.style.color = "var(--accent)";
    main.append(probe);
    const accent = getComputedStyle(probe).color;
    probe.remove();
    return {
      accent,
      background: getComputedStyle(main).backgroundColor,
      mode: document.documentElement.getAttribute("data-mode"),
    };
  });

async function previewFrame(page: Page): Promise<Frame> {
  // The first preview after the server starts takes longer than the rest.
  await expect(stage(page).locator("[data-slot=block-preview][data-sized]")).toBeVisible({
    timeout: 15_000,
  });
  const handle = await stage(page).locator("iframe").elementHandle();
  const frame = await handle?.contentFrame();
  if (!frame) throw new Error("The preview isn't on the page");
  return frame;
}

/** What a theme looks like when its preview page opens with it. */
async function direct(page: Page, theme: string, mode: string) {
  const other = await page.context().newPage();
  await other.goto(`/preview/hero-02?theme=${theme}&mode=${mode}`);
  await expect(other.locator("main[data-ready]")).toBeVisible();
  const background = await other
    .locator("main")
    .evaluate((main) => getComputedStyle(main).backgroundColor);
  await other.close();
  return background;
}

test.describe("US-BLK-07 Change the preview theme", () => {
  test("offers every free theme in light and dark, with a two-colour swatch", async ({ page }) => {
    await page.goto(url);
    await expect(select(page)).toHaveText("Kolam Light");
    await expect(async () => {
      await select(page).click();
      await expect(page.getByRole("option")).toHaveCount(11, { timeout: 500 });
    }).toPass();
    await expect(page.getByRole("option").first()).toHaveText("Kolam Light");
    await expect(page.getByRole("option", { name: "High contrast" })).toHaveCount(1);
    for (const option of await page.getByRole("option").all()) {
      await expect(option.locator("[data-slot=theme-swatch] > span")).toHaveCount(2);
    }
  });

  test("changes only the preview, in place and within 200 ms", async ({ page }) => {
    const loads: string[] = [];
    page.on("request", (request) => {
      if (request.url().includes("/preview/")) loads.push(request.url());
    });
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto(url);
    const frame = await previewFrame(page);
    const before = await look(page);
    const site = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    const siteBefore = await site();
    // The preview notes when its tokens change; both clocks count from the same epoch.
    await frame.evaluate(() => {
      const root = window as unknown as { changedAt?: number };
      new MutationObserver(() => {
        root.changedAt = performance.timeOrigin + performance.now();
      }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-mode"] });
    });
    await expect(async () => {
      await select(page).click();
      await expect(page.getByRole("option", { name: "Peacock Dark" })).toBeVisible({
        timeout: 500,
      });
    }).toPass();
    await page.evaluate(() => {
      const root = window as unknown as { pickedAt?: number };
      window.addEventListener(
        "click",
        () => {
          root.pickedAt = performance.timeOrigin + performance.now();
        },
        { capture: true, once: true },
      );
    });
    await page.getByRole("option", { name: "Peacock Dark" }).click();
    await expect(live(page)).toHaveAttribute("data-mode", "dark");
    const changedAt = await frame.evaluate(
      () => (window as unknown as { changedAt: number }).changedAt,
    );
    const pickedAt = await page.evaluate(
      () => (window as unknown as { pickedAt: number }).pickedAt,
    );
    expect(changedAt - pickedAt).toBeLessThan(200);

    const after = await look(page);
    expect(after.mode).toBe("dark");
    expect(after.accent).not.toBe(before.accent);
    expect(after.background).toBe(await direct(page, "peacock", "dark"));
    expect(await site()).toBe(siteBefore);
    // One load, from before the change: the address is the one it had.
    expect(loads.filter((address) => address.includes("hero-02?"))).toHaveLength(1);
    await expect(stage(page).locator("iframe")).toHaveAttribute("src", /theme=kolam&mode=light/);
  });

  test("draws each theme as its own preview page does", async ({ page }) => {
    await page.goto(url);
    await previewFrame(page);
    for (const [label, theme, mode] of [
      ["Neel Dark", "indigo", "dark"],
      ["Turmeric Light", "turmeric", "light"],
      ["High contrast", "high-contrast", "light"],
      ["Kolam Dark", "kolam", "dark"],
    ] as const) {
      await pick(page, label);
      const background = await direct(page, theme, mode);
      await expect
        .poll(async () => (await look(page)).background, { message: label })
        .toBe(background);
      expect((await look(page)).mode, label).toBe(mode);
    }
  });

  test("keeps the theme for the next block, whatever mode the site is in", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto(url);
    await previewFrame(page);
    await pick(page, "Neel Dark");
    expect(
      await page.evaluate(() => JSON.parse(localStorage.getItem("kolam-docs-preview") ?? "{}")),
    ).toMatchObject({ theme: "indigo", mode: "dark" });
    await page.goto("/blocks/hero-sections/hero-01");
    await expect(select(page)).toHaveText("Neel Dark");
    await expect(stage(page).locator("iframe")).toHaveAttribute("src", /theme=indigo&mode=dark/);
    await expect(live(page)).toHaveAttribute("data-mode", "dark");
    // The preview's html element takes the mode just after its main element.
    await expect.poll(async () => (await look(page)).mode).toBe("dark");
    const before = await look(page);
    for (const mode of ["dark", "light"]) {
      await expect(async () => {
        await page.getByRole("button", { name: "Dark mode" }).click();
        await expect(page.locator("html")).toHaveAttribute("data-mode", mode, { timeout: 500 });
      }).toPass();
      expect(await look(page)).toEqual(before);
    }
  });

  test("applies a theme picked before the preview has loaded", async ({ page }) => {
    let load = () => {};
    const picked = new Promise<void>((resolve) => {
      load = resolve;
    });
    await page.route("**/preview/hero-02*", async (route) => {
      await picked;
      await route.continue();
    });
    await page.goto(url, { waitUntil: "commit" });
    await expect(async () => {
      await page.getByRole("combobox", { name: "Preview theme" }).click({ timeout: 1000 });
      await page.getByRole("option", { name: "Neel Dark" }).click({ timeout: 1000 });
    }).toPass();
    const preview = page.locator("[data-slot=block-stage] [data-slot=block-preview]");
    await expect(preview).not.toHaveAttribute("data-sized");
    load();
    await expect(preview).toHaveAttribute("data-sized", "");
    await expect(
      page.frameLocator("[data-slot=block-stage] iframe").getByRole("main"),
    ).toHaveAttribute("data-mode", "dark");
  });

  test("ignores any message but the site's own tokens", async ({ page, baseURL }) => {
    await page.goto(url);
    const frame = await previewFrame(page);
    const background = async () => (await look(page)).background;
    const before = await background();
    const css = ":root, [data-mode] { --background: rgb(1, 2, 3); }";
    const toFrame = (message: unknown) =>
      page.evaluate((data) => {
        document.querySelector("iframe")?.contentWindow?.postMessage(data, "*");
      }, message);
    // Wrong in shape or type, from the right page.
    for (const message of [
      { type: "kolam:other", css },
      { type: "kolam:tokens", css, more: true },
      { type: "kolam:tokens" },
      css,
    ]) {
      await toFrame(message);
    }
    // Right in shape, but sent by the frame itself.
    await frame.evaluate((text) => {
      window.postMessage({ type: "kolam:tokens", css: text }, "*");
    }, css);
    expect(await background()).toBe(before);
    // The same tokens from the site's own page do apply, so the ones before were refused.
    await toFrame({ type: "kolam:tokens", css });
    await expect.poll(background).toBe("rgb(1, 2, 3)");

    // A page of another origin around the preview is refused as well.
    const host = "http://other.example/";
    await page.route(host, (route) =>
      route.fulfill({
        contentType: "text/html",
        body: `<iframe sandbox="allow-scripts" src="${baseURL}/preview/hero-02" width="900" height="600"></iframe>`,
      }),
    );
    await page.route("**/preview/hero-02", async (route) => {
      // Framing is allowed for the test, so only the message check stands in the way.
      const response = await route.fetch();
      const headers = response.headers();
      headers["content-security-policy"] = (headers["content-security-policy"] ?? "").replace(
        /frame-ancestors[^;]*;?/,
        "",
      );
      await route.fulfill({ response, headers });
    });
    // Browsers keep a public page's frame from loading from this machine, so the test hands over
    // the preview's scripts and styles itself.
    await page.route("**/_next/**", async (route) =>
      route.fulfill({ response: await route.fetch() }),
    );
    await page.goto(host);
    const inner = page.frameLocator("iframe").getByRole("main");
    await expect(inner).toHaveAttribute("data-ready", "");
    await toFrame({ type: "kolam:tokens", css });
    await page.waitForTimeout(200);
    expect(await inner.evaluate((main) => getComputedStyle(main).backgroundColor)).not.toBe(
      "rgb(1, 2, 3)",
    );
  });
});
