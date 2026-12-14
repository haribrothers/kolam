import { expect, type Page, test } from "@playwright/test";

// The gallery before pricing is public is the real page. Paid themes, their chip and the Dark chip
// are checked on the states sheet, which renders the gallery with every phase shipped and sample
// paid entries.
const sheet = "/system/themes-states";
const cards = (page: Page) => page.getByTestId("theme-card");
const card = (page: Page, id: string) =>
  page.locator(`[data-testid=theme-card][data-theme-id="${id}"]`);
const chips = (page: Page) =>
  page.getByRole("group", { name: "Filter themes" }).getByRole("button");
const names = (page: Page) => cards(page).getByRole("heading", { level: 2 });
const free = ["Kolam", "Neutral", "Turmeric", "Peacock", "Neel", "High contrast"];

/** The WCAG contrast ratio of two CSS colours, worked out in the page. */
async function contrast(page: Page, foreground: string, background: string): Promise<number> {
  return page.evaluate(
    ([a, b]) => {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 1;
      const context = canvas.getContext("2d", { willReadFrequently: true });
      const luminance = (colour: string) => {
        if (!context) return 0;
        context.clearRect(0, 0, 1, 1);
        context.fillStyle = colour;
        context.fillRect(0, 0, 1, 1);
        const [r = 0, g = 0, bl = 0] = context.getImageData(0, 0, 1, 1).data;
        const channel = (value: number) => {
          const c = value / 255;
          return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        };
        return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(bl);
      };
      const [light, dark] = [luminance(a ?? ""), luminance(b ?? "")].sort((x, y) => y - x);
      return ((light ?? 0) + 0.05) / ((dark ?? 0) + 0.05);
    },
    [foreground, background],
  );
}

test.describe("US-SITE-25 Browse and filter themes", () => {
  test.use({ viewport: { width: 1440, height: 900 }, colorScheme: "light" });

  test("shows the title, the lead and six theme cards before pricing is public", async ({
    page,
  }) => {
    await page.goto("/themes");
    await expect(page.getByRole("heading", { level: 1, name: "Themes" })).toBeVisible();
    await expect(page.getByRole("main")).toContainText(
      "Ready-made themes with light and dark modes. Add one with the CLI, or open it in Studio and make it yours.",
    );
    await expect(names(page)).toHaveText(free);
    await expect(page.getByTestId("theme-count")).toHaveText("6 themes");
  });

  test("hides the Free, Pro, Dark and Community chips and every Pro badge before pricing is public", async ({
    page,
  }) => {
    await page.goto("/themes");
    // "All" alone filters nothing, so the chip row isn't shown.
    await expect(chips(page)).toHaveCount(0);
    await expect(page.getByRole("main")).not.toContainText(/\bPro\b/);
    await expect(page.getByRole("main")).not.toContainText(/Mehendi|Lotus|Midnight/);
    await expect(cards(page).locator("img")).toHaveCount(0);
  });

  test("shows each card's name, modes and one-line description", async ({ page }) => {
    await page.goto("/themes");
    await expect(card(page, "kolam")).toContainText("Light + dark");
    await expect(card(page, "kolam")).toContainText(
      "Warm neutrals with a vermilion accent. The default.",
    );
    await expect(card(page, "peacock")).toContainText("Teal and blue for calm, data-heavy apps.");
    await expect(card(page, "high-contrast")).toContainText("Light only");
    await expect(card(page, "high-contrast")).not.toContainText("Light + dark");
    await expect(card(page, "indigo").getByRole("heading", { level: 2 })).toHaveText("Neel");
  });

  test("draws a free card's sample and four swatches in that theme's own tokens", async ({
    page,
  }) => {
    await page.goto("/themes");
    const accents = new Set<string>();
    for (const id of ["kolam", "turmeric", "peacock", "indigo"]) {
      const sample = card(page, id).getByTestId("theme-sample");
      await expect(sample).toHaveAttribute("role", "img");
      await expect(sample.getByText("Vikram Rao")).toBeVisible();
      await expect(sample.getByText("vikram@acme.example")).toBeVisible();
      await expect(sample.getByRole("button", { name: "Save", includeHidden: true })).toBeVisible();
      await expect(sample.getByTestId("theme-swatch")).toHaveCount(4);
      const [accent, expected] = await sample.evaluate((node) => {
        const swatches = node.querySelectorAll("[data-testid=theme-swatch]");
        const last = swatches[swatches.length - 1] as HTMLElement;
        const probe = document.createElement("span");
        probe.style.backgroundColor = "var(--accent)";
        node.append(probe);
        const value = getComputedStyle(probe).backgroundColor;
        probe.remove();
        return [getComputedStyle(last).backgroundColor, value];
      });
      expect(accent).toBe(expected);
      accents.add(accent ?? "");
    }
    // Four themes, four different accents: each sample is scoped to its own theme.
    expect(accents.size).toBe(4);
    // The page around the samples keeps the site's own theme.
    const pageAccent = await page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue("--accent").trim(),
    );
    const peacock = await card(page, "peacock")
      .getByTestId("theme-sample")
      .evaluate((node) => getComputedStyle(node).getPropertyValue("--accent").trim());
    expect(peacock).not.toBe(pageAccent);
  });

  test("uses the values the registry serves for the theme", async ({ page, request }) => {
    const item = await (
      await request.get("/r-staging/themes/peacock.json", {
        headers: {
          Authorization: `Bearer ${process.env.E2E_REGISTRY_TOKEN ?? "e2e-staging-token"}`,
        },
      })
    ).json();
    await page.goto("/themes");
    const values = await card(page, "peacock")
      .getByTestId("theme-sample")
      .evaluate((node) => {
        const style = getComputedStyle(node);
        return ["background", "foreground", "primary", "accent"].map((name) =>
          style.getPropertyValue(`--${name}`).trim().toLowerCase(),
        );
      });
    expect(values).toEqual(
      ["background", "foreground", "primary", "accent"].map((name) =>
        String(item.tokens.light[name]).toLowerCase(),
      ),
    );
  });

  test("draws the samples in their dark values when the page is dark, but not High contrast", async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/themes");
    const scheme = (id: string) =>
      card(page, id)
        .getByTestId("theme-sample")
        .evaluate((node) => getComputedStyle(node).colorScheme);
    expect(await scheme("peacock")).toBe("dark");
    expect(await scheme("kolam")).toBe("dark");
    expect(await scheme("high-contrast")).toBe("light");
  });

  test("gives the High contrast card 7:1 text and a 3 px focus ring", async ({ page }) => {
    await page.goto("/themes");
    const sample = card(page, "high-contrast").getByTestId("theme-sample");
    const colours = await sample.evaluate((node) => {
      const of = (text: string) => {
        const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
        for (let current = walker.nextNode(); current; current = walker.nextNode()) {
          if (current.textContent?.trim() === text) return current.parentElement as HTMLElement;
        }
        throw new Error(`no ${text}`);
      };
      const ground = (element: HTMLElement) => {
        for (let current: HTMLElement | null = element; current; current = current.parentElement) {
          const colour = getComputedStyle(current).backgroundColor;
          if (colour !== "rgba(0, 0, 0, 0)" && colour !== "transparent") return colour;
        }
        return "white";
      };
      return ["Vikram Rao", "vikram@acme.example", "Owner", "Email updates", "Save"].map((text) => {
        const element = of(text);
        return { text, colour: getComputedStyle(element).color, ground: ground(element) };
      });
    });
    for (const { text, colour, ground } of colours) {
      expect(await contrast(page, colour, ground), text).toBeGreaterThanOrEqual(7);
    }
    const ring = await sample.evaluate((node) => {
      const save = [...node.querySelectorAll("button")].find((b) => b.textContent === "Save");
      return {
        width: getComputedStyle(node).getPropertyValue("--ring-width").trim(),
        shadow: save ? getComputedStyle(save).boxShadow : "",
      };
    });
    expect(ring.width).toBe("3px");
    // The ring is drawn on Save: a 2 px gap, then the ring out to 5 px.
    expect(ring.shadow).toMatch(/0px 0px 0px 2px.*0px 0px 0px 5px/);
  });

  test("keeps the samples out of the Tab order and names each as a picture", async ({ page }) => {
    await page.goto("/themes");
    await expect(page.getByRole("img", { name: "Peacock theme sample" })).toBeVisible();
    const focusable = await cards(page)
      .first()
      .evaluate((node) => {
        const sample = node.querySelector("[data-testid=theme-sample]");
        return [...(sample?.querySelectorAll("button, input, [tabindex]") ?? [])].filter(
          (element) => !element.closest("[inert]"),
        ).length;
      });
    expect(focusable).toBe(0);
    // From the section tabs under the heading, Tab goes straight to the first card's Copy command.
    await page
      .getByRole("tablist", { name: "Styling pages" })
      .getByRole("tab", { selected: true })
      .focus();
    await page.keyboard.press("Tab");
    await expect(cards(page).first().getByRole("button", { name: "Copy command" })).toBeFocused();
  });

  test("shows Free themes for the Free chip and keeps the choice in the URL", async ({ page }) => {
    await page.goto(sheet);
    await page.getByRole("button", { name: "Free", exact: true }).click();
    await expect(page).toHaveURL(/\?filter=free$/);
    await expect(names(page)).toHaveText(free);
    await page.reload();
    await expect(page.getByRole("button", { name: "Free", exact: true })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  test("lays the cards out four across, two on a tablet and one on a phone", async ({ page }) => {
    for (const [width, columns] of [
      [1440, 4],
      [800, 2],
      [390, 1],
    ] as const) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/themes");
      const tops = await cards(page).evaluateAll((nodes) =>
        nodes.map((node) => Math.round(node.getBoundingClientRect().top)),
      );
      expect(tops.filter((top) => top === tops[0])).toHaveLength(columns);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    }
  });

  test.describe("once pricing is public", () => {
    test("shows nine cards with the paid themes before High contrast", async ({ page }) => {
      await page.goto(sheet);
      await expect(names(page)).toHaveText([
        "Kolam",
        "Neutral",
        "Turmeric",
        "Peacock",
        "Neel",
        "Mehendi",
        "Lotus",
        "Midnight",
        "High contrast",
      ]);
      await expect(card(page, "midnight")).toContainText("Dark only");
      await expect(card(page, "lotus")).toContainText("Soft pink and plum for consumer apps.");
    });

    test("shows a paid card as a picture with alt text, four swatches and a Pro badge", async ({
      page,
    }) => {
      await page.goto(sheet);
      for (const [id, name] of [
        ["mehendi", "Mehendi"],
        ["lotus", "Lotus"],
        ["midnight", "Midnight"],
      ] as const) {
        const paid = card(page, id);
        const picture = paid.getByRole("img", { name: `${name} theme preview` });
        await expect(picture).toBeVisible();
        await expect(picture).toHaveAttribute("loading", "lazy");
        await expect(picture).toHaveAttribute("width", "640");
        await expect(picture).toHaveAttribute("height", "400");
        await expect(paid.getByTestId("theme-swatch")).toHaveCount(4);
        await expect(paid.getByTestId("theme-sample")).toHaveCount(0);
        await expect(paid.locator("[data-slot=badge]")).toHaveText(["Pro"]);
      }
      await expect(
        card(page, "kolam").locator("[data-slot=badge]", { hasText: "Pro" }),
      ).toHaveCount(0);
    });

    test("sends no paid theme's tokens to the browser", async ({ page }) => {
      await page.goto(sheet);
      const css = await page.locator("main style").first().textContent();
      expect(css).toContain('[data-theme-sample="peacock"]');
      for (const id of ["mehendi", "lotus", "midnight"]) {
        expect(css).not.toContain(id);
        const scoped = await card(page, id).evaluate(
          (node) => node.querySelectorAll("[data-theme-sample], [data-theme]").length,
        );
        expect(scoped).toBe(0);
      }
    });

    test("filters by Pro, Free and Dark, and hides Community while it has no themes", async ({
      page,
    }) => {
      await page.goto(sheet);
      await expect(chips(page)).toHaveText(["All", "Free", "Pro", "Dark"]);
      await page.getByRole("button", { name: "Pro", exact: true }).click();
      await expect(page).toHaveURL(/\?filter=pro$/);
      await expect(names(page)).toHaveText(["Mehendi", "Lotus", "Midnight"]);
      await page.getByRole("button", { name: "Free", exact: true }).click();
      await expect(names(page)).toHaveText(free);
      await page.getByRole("button", { name: "Dark", exact: true }).click();
      await expect(names(page)).toHaveText(["Midnight"]);
      await expect(page.getByTestId("theme-count")).toHaveText("1 theme");
      await page.getByRole("button", { name: "All", exact: true }).click();
      await expect(cards(page)).toHaveCount(9);
    });
  });
});
