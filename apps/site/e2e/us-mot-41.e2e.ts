import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { fetchItem, itemResult, resolveRegistry } from "@kolamui/registry";
import { stagingToken } from "../playwright.config";
import { effectHref, galleryEffects } from "../src/lib/effects-gallery";
import type { PlaygroundControl } from "../src/lib/live-playground/controls";
import { playgroundVariants, variantControls } from "../src/lib/live-playground/variants";
import { navCode } from "../src/lib/nav-code";
import {
  expectCode,
  onCode,
  openAnimation,
  pickStyle,
  pickTheme,
  showRail,
  showView,
  toggleReducedMotion,
} from "./support/animation-playground";
import { arrived } from "./support/arrived";
import { pauseMovement } from "./support/pause-movement";
import { expect, type Page, test } from "./support/test";

/** Each phase-3 effect's controls, in the order its Customise panel lists them. */
const controlLabels: Record<string, string[]> = {
  "pulli-field": [
    "Lens",
    "Shape",
    "Columns",
    "Rows",
    "Dot size",
    "Dot colour",
    "Crest colour",
    "Effect",
    "Wave speed",
    "Paused",
    "Click ripple",
    "Quiet zone",
    "Quiet padding",
    "Quiet feather",
    "Quiet shape",
  ],
  marquee: ["Speed", "Reverse", "Scroll boost", "Drag", "Gap", "Edges"],
  "glow-card": ["Light", "Glow size", "Intensity", "Glow colour"],
  "text-shimmer": ["Text", "Element", "Speed"],
  "number-roll": ["Value", "Start from", "Format", "Locale"],
  typewriter: ["Text", "Element", "Speed", "Caret"],
  "kolam-spinner": ["Size", "Colour", "Label"],
  "kolam-check": ["Size", "Label"],
  "kolam-pattern": ["Pattern", "Unfinished", "Line colour", "Animate"],
};

/** Every control an item is served with, whether the playground shows it at the start or not. */
const servedLabels: Record<string, string[]> = {
  marquee: [
    "Speed",
    "Reverse",
    "Scroll boost",
    "Drag",
    "Gap",
    "Edges",
    "Bend",
    "Shape",
    "Reach",
    "Colour fringe",
  ],
  "pulli-field": [
    "Lens",
    "Shape",
    "Columns",
    "Rows",
    "Dot size",
    "Dot gap",
    "Arrangement",
    "Lens size",
    "Lens strength",
    "Twist",
    "Glow",
    "Glow size",
    "Dot colour",
    "Crest colour",
    "Colour 1",
    "Colour 2",
    "Glow colour",
    "Colour angle",
    "Rest opacity",
    "Effect",
    "Wave speed",
    "Wave height",
    "Sparkle",
    "Paused",
    "Hold to zoom",
    "Click ripple",
    "Quiet zone",
    "Quiet padding",
    "Quiet feather",
    "Quiet shape",
  ],
  "glow-card": [
    "Light",
    "Glow size",
    "Intensity",
    "Dot shape",
    "Dot size",
    "Dot gap",
    "Middle fade",
    "Glow colour",
    "Colour 1",
    "Colour 2",
    "Colour 3",
    "Trigger",
    "From",
    "Spread time",
    "Twinkle",
    "Swell",
    "Click effect",
  ],
};

/** Effects whose label is a control: the status they say aloud. */
// Kolam status and the pulli loader say what is happening; slide to confirm's label is the words on its track.
const spokenLabels = new Set([
  "kolam-spinner",
  "kolam-check",
  "kolam-status",
  "pulli-loader",
  "slide-to-confirm",
]);

const reducedLines: Record<string, string> = {
  "pulli-field":
    "Reduced motion: every dot rests in the dot colour and no waves or click ripples run. A lens stays where it is.",
  marquee: "Reduced motion: the items stand still, side by side, and don't scroll.",
  "glow-card":
    "Reduced motion: the glow stays centred and doesn't follow the pointer. The dots show at once and don't twinkle.",
  "text-shimmer": "Reduced motion: the text is plain foreground, with no sheen.",
  "number-roll": "Reduced motion: the new value shows at once, without rolling.",
  typewriter: "Reduced motion: the full text shows at once and the caret holds still.",
  "kolam-spinner":
    "Reduced motion: it keeps turning at one third of its speed, so the wait still shows.",
  "kolam-check": "Reduced motion: it shows the loop and the check drawn at once.",
  "kolam-pattern":
    "Reduced motion: the pattern shows already drawn, or stopped a quarter of the way, with no trace.",
};

// An item that isn't listed above shows what its registry item says, so a new one needs no entry.
for (const { name } of galleryEffects) {
  const file = new URL(`../public/r-staging/${name}.json`, import.meta.url);
  const { meta } = JSON.parse(readFileSync(file, "utf8")) as {
    meta: { controls: PlaygroundControl[]; reducedMotion: string };
  };
  // An item that is several things shows only the controls the one it starts as uses.
  const start = Object.fromEntries(meta.controls.map((control) => [control.prop, control.default]));
  servedLabels[name] ??= controlLabels[name] ?? meta.controls.map((control) => control.label);
  controlLabels[name] ??= variantControls(playgroundVariants[name], meta.controls, start).map(
    (control) => control.label,
  );
  reducedLines[name] ??=
    `Reduced motion: ${meta.reducedMotion.charAt(0).toLowerCase()}${meta.reducedMotion.slice(1)}`;
}

const open = openAnimation;

const panel = (page: Page) => page.getByTestId("customise-panel");
const stage = (page: Page) => page.getByTestId("playground-stage");
const query = (page: Page) => new URL(page.url()).search;

/** The label of each control in the Customise panel, in order. */
const shownLabels = (page: Page) =>
  panel(page)
    .locator("[data-control-row]")
    .evaluateAll((rows) =>
      rows.map((row) => {
        // A switch is its own row; every other control has a labelled first line.
        const label = row.querySelector("[id$='-label']") ?? row.querySelector("[id]") ?? row;
        return (label.textContent ?? "").trim();
      }),
    );

test.describe("US-MOT-41 Tune any effect in its playground and copy the code", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  // In parts, so they run side by side, each within its time.
  for (const part of [0, 1, 2, 3])
    test(`each effect's page has its install command, a plain stage, its own controls and its code (part ${part + 1} of 4)`, async ({
      page,
    }) => {
      for (const effect of galleryEffects.filter((_, at) => at % 4 === part)) {
        await open(page, effectHref(effect));
        await expect(page.getByRole("heading", { level: 1 })).toHaveText(effect.title);
        await expect(page.locator("main")).toContainText(`npx kolamui add ${effect.name}`);
        await expect(stage(page)).toBeVisible();
        expect(
          await stage(page).evaluate((element) => getComputedStyle(element).backgroundImage),
        ).toBe("none");
        await expect(panel(page).getByRole("heading", { name: "Customise" })).toBeAttached();
        expect(await shownLabels(page), effect.name).toEqual(controlLabels[effect.name]);
        await expect(page.getByTestId("customise-note")).toHaveText(
          reducedLines[effect.name] as string,
        );
        await expectCode(
          page,
          navCode[effect.name]?.importFrom ?? `@/components/ui/${effect.name}`,
        );
        // Accessibility props such as a marquee's label are never controls, except a spoken status.
        if (!spokenLabels.has(effect.name)) {
          await expect(panel(page).getByText("Label", { exact: true })).toHaveCount(0);
        }
      }
    });

  test('"Fast" updates the preview and writes <Marquee speed="fast">, and Reset brings back a bare one', async ({
    page,
  }) => {
    await open(page, "/effects/marquee");
    const marquee = stage(page).locator("[data-slot=marquee]");
    await expect(marquee).toHaveAttribute("style", /\* 6\)/);
    await expectCode(page, '<Marquee label="Customer logos">');

    await panel(page).getByRole("radio", { name: "Fast" }).click();
    // Six logos at half the loop time each.
    await expect(marquee).toHaveAttribute("style", /\* 3\)/);
    await expectCode(page, '<Marquee label="Customer logos" speed="fast">');
    await onCode(page, async (code) => {
      const comment = code.getByTestId("share-comment");
      await expect(comment).toContainText("Only changed props are written. Share this setup:");
      await expect(comment).toContainText("/effects/marquee?speed=fast");
    });
    expect(query(page)).toBe("?speed=fast");

    await panel(page).getByRole("combobox", { name: "Edges" }).click();
    await page.getByRole("option", { name: "Fade" }).click();
    await expectCode(page, '<Marquee label="Customer logos" speed="fast" edges="fade">');
    expect(query(page)).toBe("?speed=fast&edges=fade");

    await panel(page).getByRole("button", { name: "Reset" }).click();
    await expectCode(page, '<Marquee label="Customer logos">');
    await onCode(page, (code) => expect(code).not.toContainText("speed="));
    await expect(marquee).toHaveAttribute("style", /\* 6\)/);
    await expect(panel(page).getByRole("radio", { name: "Normal" })).toBeChecked();
    expect(query(page)).toBe("");
  });

  test("a slider and a colour swatch update the glow card's glow and its code", async ({
    page,
  }) => {
    await open(page, "/effects/glow-card");
    const card = stage(page).locator("[data-slot=glow-card]");
    await expect(card).toHaveAttribute("style", /--k-glow-size: ?60%/);
    const size = panel(page).getByRole("slider", { name: "Glow size" });
    await size.focus();
    for (let i = 0; i < 12; i++) await page.keyboard.press("ArrowRight");
    await expect(card).toHaveAttribute("style", /--k-glow-size: ?72%/);
    await expectCode(page, "<GlowCard glowSize={72}>");

    // Theme tokens, shown as swatches.
    const swatches = panel(page)
      .getByRole("radiogroup", { name: "Glow colour" })
      .getByRole("radio");
    await expect(swatches).toHaveCount(7);
    const names = await swatches.evaluateAll((inputs) =>
      inputs.map((input) => input.getAttribute("aria-label")),
    );
    expect(names).toEqual([
      "Accent",
      "Foreground",
      "Chart 1",
      "Chart 2",
      "Chart 3",
      "Chart 4",
      "Chart 5",
    ]);
    await panel(page).getByRole("radio", { name: "Chart 2" }).check();
    await expect(card).toHaveAttribute("style", /var\(--chart-2, ?var\(--accent\)\)/);
    await expectCode(page, '<GlowCard glowSize={72} glow="chart-2">');
    expect(query(page)).toBe("?glowSize=72&glow=chart-2");
  });

  test("restores the settings from the query string, and drops a value a control can't take", async ({
    page,
  }) => {
    await open(page, "/effects/marquee?speed=fast&gap=lg&reverse=true");
    await expect(panel(page).getByRole("radio", { name: "Fast" })).toBeChecked();
    await expect(panel(page).getByRole("radio", { name: "Large" })).toBeChecked();
    await expect(panel(page).getByRole("switch", { name: "Reverse" })).toBeChecked();
    await expectCode(page, '<Marquee label="Customer logos" speed="fast" reverse gap="lg">');

    await open(page, "/effects/marquee?speed=warp&gap=lg&edges=maybe");
    await expect(panel(page).getByRole("radio", { name: "Normal" })).toBeChecked();
    await expect(panel(page).getByRole("radio", { name: "Large" })).toBeChecked();
    await expect.poll(() => query(page)).toBe("?gap=lg");
    await expectCode(page, '<Marquee label="Customer logos" gap="lg">');

    await open(page, "/effects/glow-card?glowSize=200&intensity=0.3&glow=tomato");
    await expect.poll(() => query(page)).toBe("?intensity=0.3");
    await expectCode(page, "<GlowCard intensity={0.3}>");

    await open(page, "/effects/text-shimmer?children=Launch%20day&as=h2");
    await expect(stage(page).locator("h2[data-slot=text-shimmer]")).toHaveText("Launch day");
    await expectCode(page, '<TextShimmer as="h2">');
    await expectCode(page, "Launch day");
  });

  test("the Style tab changes the stage's theme, look, mode and direction, and holds it still with reduced motion", async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await open(page, "/effects/marquee");
    const style = await showRail(page, "Style");
    for (const name of ["Light", "Dark", "High contrast", "LTR", "RTL"]) {
      await expect(style.getByRole("radio", { name, exact: true })).toBeVisible();
    }
    await expect(stage(page)).toHaveAttribute("data-mode", "light");
    const background = () =>
      stage(page).evaluate((element) => getComputedStyle(element).backgroundColor);
    const light = await background();

    await pickStyle(page, "Dark");
    await expect(stage(page)).toHaveAttribute("data-mode", "dark");
    await expect.poll(background).not.toBe(light);
    // The page around it keeps the site's mode.
    await expect(page.locator("html")).not.toHaveAttribute("data-mode", "dark");

    await pickStyle(page, "High contrast");
    await expect(
      page.locator("[data-theme=high-contrast] > [data-testid=playground-stage]"),
    ).toBeVisible();
    await expect(stage(page)).not.toHaveAttribute("data-mode");

    await pickStyle(page, "Light");
    await pickTheme(page, "Peacock");
    await expect(
      page.locator("[data-theme=peacock] > [data-testid=playground-stage]"),
    ).toBeVisible();
    await expect.poll(background).not.toBe(light);

    await pickStyle(page, "RTL");
    await expect(stage(page)).toHaveAttribute("dir", "rtl");

    const marquee = stage(page).locator("[data-slot=marquee]");
    await expect(marquee).not.toHaveAttribute("data-still");
    await toggleReducedMotion(page);
    await expect(marquee).toHaveAttribute("data-still", "");
    await toggleReducedMotion(page);
    await expect(marquee).not.toHaveAttribute("data-still");
  });

  test("Replay plays an effect that runs once from the start", async ({ page }) => {
    await open(page, "/effects/typewriter");
    const typed = stage(page).locator("[data-slot=typewriter]");
    await expect(typed).toContainText("Build it once. Theme it forever.");
    const before = await typed.elementHandle();
    await page.getByTestId("playground-bar").getByRole("button", { name: "Replay" }).click();
    // A fresh element: the typing starts over.
    await expect
      .poll(async () => typed.evaluate((element, old) => element !== old, before))
      .toBe(true);
  });

  test('"Copy code" puts the code on the clipboard and shows "Copied" for 2 seconds', async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await open(page, "/effects/marquee?speed=fast");
    await showView(page, "Code");
    const button = page.getByTestId("code-panel").getByRole("button", { name: "Copy code" });
    await button.click();
    await expect(page.getByTestId("code-panel")).toContainText("Copied");
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toContain('import { Marquee } from "@/components/ui/marquee"');
    expect(copied).toContain('<Marquee label="Customer logos" speed="fast">');
    expect(copied).not.toContain("Share this setup");
    await page.waitForTimeout(2100);
    await expect(page.getByTestId("code-panel")).not.toContainText("Copied");
  });

  test('lists every family under "EFFECTS" with the current one open, then "All effects"', async ({
    page,
  }) => {
    await open(page, "/effects/glow-card");
    const menu = page.getByRole("navigation", { name: "Effects" });
    for (const family of ["Text", "Cards", "Carousels"]) {
      await expect(menu.getByRole("button", { name: family })).toBeVisible();
    }
    await expect(menu.getByRole("button", { name: "Cards" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    await expect(menu.getByRole("button", { name: "Text" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    await expect(menu.getByRole("link", { name: "Glow card" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(menu.getByRole("link", { name: "Typewriter" })).toBeHidden();
    await menu.getByRole("button", { name: "Text" }).click();
    await expect(menu.getByRole("link", { name: "Typewriter" })).toHaveAttribute(
      "href",
      "/effects/typewriter",
    );
    await expect(menu.getByRole("link").last()).toHaveText("All effects");
    await expect(menu.getByRole("link", { name: "All effects" })).toHaveAttribute(
      "href",
      "/effects",
    );
  });

  test("has the effect page's sections and tags, and none of the component page's extras", async ({
    page,
    request,
  }) => {
    await open(page, "/effects/glow-card");
    await expect(
      page.getByRole("navigation", { name: "Breadcrumb" }).getByRole("listitem"),
    ).toHaveText(["Effects", "Cards"]);
    await expect(page.getByTestId("effect-tags").getByRole("listitem")).toHaveText([
      "Cards",
      "Pointer",
    ]);
    await expect(page.getByTestId("effect-tags")).not.toContainText("Free");
    for (const heading of ["Installation", "Reduced motion", "Props", "Accessibility", "Related"]) {
      await expect(page.getByRole("heading", { level: 2, name: heading })).toBeVisible();
    }
    const toc = page.getByRole("navigation", { name: "On this page" });
    await expect(toc.getByRole("link")).toHaveText([
      "Playground",
      "Installation",
      "Reduced motion",
      "Props",
      "Accessibility",
      "Related",
    ]);
    await expect(
      page.locator("#reduced-motion + p, section[aria-labelledby=reduced-motion] p"),
    ).toContainText("The glow stays centred and doesn't follow the pointer.");
    await expect(page.getByTestId("related-effects").getByRole("link")).toHaveCount(3);
    for (const name of ["Examples", "Changelog"]) {
      await expect(page.getByRole("heading", { name })).toHaveCount(0);
    }
    for (const name of [/Copy prompt/, /Copy as Markdown/, /Copy page/]) {
      await expect(page.getByRole("button", { name })).toHaveCount(0);
    }
    await expect(page.getByText("Radix available")).toHaveCount(0);
    await expect(page.getByRole("radio", { name: "Radix" })).toHaveCount(0);

    // The page's Markdown copy is still served.
    const markdown = await request.get("/effects/glow-card.md");
    expect(markdown.status()).toBe(200);
    const text = await markdown.text();
    expect(text).toContain("# Glow card");
    expect(text).toContain("## Reduced motion");
  });

  test("the served item carries its controls, which kolam_get_item returns", async ({
    baseURL,
  }) => {
    const registry = resolveRegistry({
      env: { KOLAM_REGISTRY_URL: `${baseURL}/r-staging`, KOLAM_REGISTRY_TOKEN: stagingToken },
    });
    for (const effect of galleryEffects) {
      const item = await fetchItem(registry, effect.name);
      const result = itemResult(item, {
        id: effect.name,
        registry: "@kolam",
        packages: [],
        files: [],
        docs: null,
      });
      expect(
        result.controls?.map((control) => control.label),
        effect.name,
      ).toEqual(servedLabels[effect.name]);
    }
  });

  test.describe("on a phone", () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

    test("Customise opens the controls in a sheet, and the code follows them", async ({ page }) => {
      await open(page, "/effects/marquee");
      await page.getByTestId("customise-button").click();
      const sheet = page.getByTestId("customise-sheet");
      // The groups start folded on a phone.
      await sheet.getByRole("button", { name: "Movement" }).click();
      await sheet.getByRole("radio", { name: "Fast" }).click();
      await sheet.getByRole("button", { name: "Close customise panel" }).click();
      await expectCode(page, 'speed="fast"');
    });
  });

  for (const look of ["light", "dark", "high-contrast"] as const) {
    for (const width of [1440, 390]) {
      // Every effect is looked at. In parts, so they run side by side, each within its time.
      const parts = 12;
      for (let part = 0; part < parts; part += 1) {
        test(`has no axe violations (${look}, ${width} px, part ${part + 1} of ${parts})`, async ({
          page,
        }) => {
          await page.setViewportSize({ width, height: 1000 });
          await page.emulateMedia({ colorScheme: look === "dark" ? "dark" : "light" });
          for (const effect of galleryEffects.filter((_, at) => at % parts === part)) {
            await open(
              page,
              `${effectHref(effect)}${look === "high-contrast" ? "?stage-mode=high-contrast" : ""}`,
            );
            if (look === "high-contrast") {
              await page.evaluate(() =>
                document.documentElement.setAttribute("data-theme", "high-contrast"),
              );
            }
            await pauseMovement(page);
            await arrived(page);
            const results = await new AxeBuilder({ page }).analyze();
            expect.soft(results.violations, effect.name).toEqual([]);
          }
        });
      }
    }
  }
});
