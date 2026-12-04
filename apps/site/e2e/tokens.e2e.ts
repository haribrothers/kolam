import { ThemeScript } from "@internal/ui/components/theme-provider";
import { expect, test } from "@playwright/test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { showPage, style, tokenValue } from "./support/kolam-css";

const hex = (rgb: string) => rgb.toUpperCase();

test.describe("light and dark mode", () => {
  test("data-mode=dark switches every semantic token", async ({ page }) => {
    await showPage(page, '<main id="m">Hi</main>', { htmlAttributes: 'data-mode="dark"' });
    expect(hex(await tokenValue(page, "#m", "--background"))).toBe("#0F0F11");
    expect(hex(await tokenValue(page, "#m", "--accent"))).toBe("#F26B47");
    expect(hex(await tokenValue(page, "#m", "--accent-foreground"))).toBe("#18181B");
    expect(await tokenValue(page, "#m", "--shadow-overlay")).not.toBe("");
  });

  test("follows the OS colour scheme when no data-mode is set", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await showPage(page, '<main id="m">Hi</main>');
    expect(hex(await tokenValue(page, "#m", "--background"))).toBe("#0F0F11");
  });

  test("data-mode on a div scopes dark mode to that subtree", async ({ page }) => {
    await showPage(page, '<p id="out">Out</p><div data-mode="dark"><p id="in">In</p></div>', {
      htmlAttributes: 'data-mode="light"',
    });
    expect(hex(await tokenValue(page, "#in", "--background"))).toBe("#0F0F11");
    expect(hex(await tokenValue(page, "#out", "--background"))).toBe("#FFFFFF");
  });

  test("the dark: variant follows data-mode", async ({ page }) => {
    await showPage(
      page,
      '<div data-mode="dark"><p id="p" class="text-foreground dark:underline">x</p></div>',
    );
    expect(await style(page, "#p", "text-decoration-line")).toBe("underline");
  });

  test("ThemeScript paints the stored mode before the body renders, with a CSP nonce", async ({
    page,
  }) => {
    const script = renderToStaticMarkup(createElement(ThemeScript, { nonce: "n0nce" }));
    const body =
      '<script nonce="n0nce">window.firstMode = document.documentElement.dataset.mode;</script><main id="m">Hi</main>';
    await showPage(page, body, {
      head: script,
      headers: { "Content-Security-Policy": "script-src 'nonce-n0nce'" },
    });
    await page.evaluate(() => localStorage.setItem("kolam-mode", "dark"));
    await page.reload();
    expect(await page.evaluate(() => (window as unknown as { firstMode: string }).firstMode)).toBe(
      "dark",
    );
    expect(hex(await tokenValue(page, "#m", "--background"))).toBe("#0F0F11");
  });
});

test.describe("high contrast", () => {
  test("is light only, with a 3 px ring", async ({ page }) => {
    await showPage(page, '<button id="b" class="shadow-focus-ring">Go</button>', {
      htmlAttributes: 'data-theme="high-contrast" data-mode="dark"',
    });
    expect(hex(await tokenValue(page, "#b", "--foreground"))).toBe("#000000");
    expect(hex(await tokenValue(page, "#b", "--background"))).toBe("#FFFFFF");
    expect(await tokenValue(page, "#b", "--ring-width")).toBe("3px");
    expect(await style(page, "#b", "box-shadow")).toContain("0px 0px 0px 5px");
  });

  test("prefers-contrast: more applies the contrast set in light mode only", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light", contrast: "more" });
    await showPage(page, '<p id="p">x</p>');
    expect(hex(await tokenValue(page, "#p", "--accent"))).toBe("#B83A17");
    await page.emulateMedia({ colorScheme: "dark", contrast: "more" });
    expect(hex(await tokenValue(page, "#p", "--accent"))).toBe("#F26B47");
  });
});

test.describe("density", () => {
  const controls = (id: string) =>
    `<button id="${id}" class="h-control">md</button><button id="${id}-lg" class="h-control-lg">lg</button><button id="${id}-sm" class="h-control-sm">sm</button><div id="${id}-card" class="p-card-padding">card</div>`;

  test("sets the default control height and card padding by data-density", async ({ page }) => {
    await showPage(
      page,
      `<section data-density="compact">${controls("c")}</section><section>${controls("d")}</section><section data-density="comfortable">${controls("f")}</section>`,
    );
    expect(await style(page, "#c", "height")).toBe("32px");
    expect(await style(page, "#d", "height")).toBe("38px");
    expect(await style(page, "#f", "height")).toBe("44px");
    expect(await style(page, "#c-lg", "height")).toBe("44px");
    expect(await style(page, "#f-sm", "height")).toBe("32px");
    expect(await style(page, "#c-card", "padding-top")).toBe("12px");
    expect(await style(page, "#d-card", "padding-top")).toBe("16px");
    expect(await style(page, "#f-card", "padding-top")).toBe("24px");
  });

  test("the nearest ancestor wins", async ({ page }) => {
    await showPage(
      page,
      '<section data-density="comfortable"><div data-density="compact"><button id="b" class="h-control">x</button></div></section>',
    );
    expect(await style(page, "#b", "height")).toBe("32px");
  });

  test("kolam.json density is the project default with no attribute", async ({ page }) => {
    await showPage(
      page,
      '<button id="b" class="h-control">x</button><div id="t" class="h-table-row">r</div>',
      {
        settings: { density: "compact" },
      },
    );
    expect(await style(page, "#b", "height")).toBe("32px");
    expect(await style(page, "#t", "height")).toBe("32px");
  });
});

test.describe("radius", () => {
  const shapes =
    '<button id="control" class="rounded-control">c</button><span id="badge" class="rounded-badge">b</span><div id="overlay" class="rounded-overlay">o</div><div id="card" class="rounded-card">k</div><span id="avatar" class="rounded-full">a</span>';

  for (const [radius, control, card] of [
    ["none", "0px", "0px"],
    ["sm", "4px", "8px"],
    ["md", "8px", "12px"],
    ["lg", "12px", "16px"],
  ] as const) {
    test(`"${radius}" rounds controls ${control} and cards ${card}`, async ({ page }) => {
      await showPage(page, shapes, { settings: { radius } });
      expect(await style(page, "#control", "border-top-left-radius")).toBe(control);
      expect(await style(page, "#card", "border-top-left-radius")).toBe(card);
      expect(await style(page, "#avatar", "border-top-left-radius")).toBe("9999px");
    });
  }

  test('"md" sets badges 6 px and overlays 10 px', async ({ page }) => {
    await showPage(page, shapes);
    expect(await style(page, "#badge", "border-top-left-radius")).toBe("6px");
    expect(await style(page, "#overlay", "border-top-left-radius")).toBe("10px");
  });

  test('"full" makes controls and badges pills and cards 20 px', async ({ page }) => {
    await showPage(page, shapes, { settings: { radius: "full" } });
    expect(await style(page, "#control", "border-top-left-radius")).toBe("9999px");
    expect(await style(page, "#badge", "border-top-left-radius")).toBe("9999px");
    expect(await style(page, "#card", "border-top-left-radius")).toBe("20px");
  });
});

test.describe("layout style", () => {
  const card = (id: string, attrs = "") =>
    `<div id="${id}" ${attrs} class="bg-surface border border-border rounded-card inset:rounded-3xl inset:border-0">card</div>`;

  test("flat cards have a 1 px border, radius-xl and no shadow", async ({ page }) => {
    await showPage(page, card("c"));
    expect(await style(page, "#c", "border-top-width")).toBe("1px");
    expect(await style(page, "#c", "border-top-left-radius")).toBe("12px");
    expect(await style(page, "#c", "box-shadow")).toBe("none");
  });

  test("an inset project gives cards radius-3xl, no border, and the inset ground", async ({
    page,
  }) => {
    await showPage(page, card("c"), { settings: { style: "inset" } });
    expect(await style(page, "#c", "border-top-width")).toBe("0px");
    expect(await style(page, "#c", "border-top-left-radius")).toBe("20px");
    expect(hex(await style(page, "body", "background-color"))).not.toBe("RGB(255, 255, 255)");
    expect(await tokenValue(page, "body", "--layout-style")).toBe("inset");
  });

  test("a flat project shell marked inset makes its cards inset", async ({ page }) => {
    await showPage(page, `<div data-layout-style="inset">${card("c")}</div>${card("outside")}`);
    expect(await style(page, "#c", "border-top-left-radius")).toBe("20px");
    expect(await style(page, "#outside", "border-top-left-radius")).toBe("12px");
  });

  test("a single card marked flat in an inset page still follows the page", async ({ page }) => {
    await showPage(page, card("c", 'data-layout-style="flat"'), { settings: { style: "inset" } });
    expect(await style(page, "#c", "border-top-left-radius")).toBe("20px");
  });
});
