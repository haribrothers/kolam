import AxeBuilder from "@axe-core/playwright";
import { effectHref, galleryEffects } from "../src/lib/effects-gallery";
import {
  expectCode,
  onCode,
  openAnimation,
  pickPreset,
  showRail,
  toggleReducedMotion,
} from "./support/animation-playground";
import { groupsOf } from "./support/library-rules";
import { expect, type Page, test } from "./support/test";

const panel = (page: Page) => page.getByTestId("customise-panel");
const stage = (page: Page) => page.getByTestId("playground-stage");
const query = (page: Page) => new URL(page.url()).searchParams;
const preset = (page: Page) => panel(page).getByRole("combobox", { name: "Preset" });

/** Opens "Custom…" of a colour control and types a hex code into Kolam's colour picker. */
async function customColour(page: Page, label: string, hex: string) {
  await panel(page)
    .getByRole("button", { name: `Custom ${label}…` })
    .click();
  const field = page.getByRole("textbox", { name: "Hex colour" });
  await field.fill(hex);
  await field.press("Enter");
}

test.describe("US-MOT-48 Start from a named preset and grouped controls in any playground", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  for (const group of groupsOf(galleryEffects, 20)) {
    const names = `${group[0]?.name} to ${group.at(-1)?.name}`;
    test(`every item opens on its first preset: ${names}`, async ({ page }) => {
      for (const effect of group) {
        await openAnimation(page, effectHref(effect));
        await expect(preset(page), effect.name).not.toHaveText("Custom");
        expect(query(page).size, effect.name).toBe(0);
        await expect(panel(page).getByRole("heading", { level: 3 }).first()).toBeVisible();
        await preset(page).click();
        await expect(page.getByRole("option").nth(1), effect.name).toBeVisible();
        await page.keyboard.press("Escape");
      }
    });
  }

  test("an item's controls stand under headings that fold", async ({ page }) => {
    await openAnimation(page, "/backgrounds/pulli-field");
    await expect(preset(page)).toHaveText("Courtyard");
    await expect(panel(page).getByRole("heading", { level: 3 })).toHaveText([
      "Shape",
      "Colour",
      "Movement",
      "Pointer",
      "Text",
    ]);
    await panel(page).getByRole("button", { name: "Shape" }).click();
    await expect(panel(page).getByRole("slider", { name: "Columns" })).toBeHidden();
  });

  test('a preset sets the stage and the code; a change reads "Custom" and writes only what differs', async ({
    page,
  }) => {
    await openAnimation(page, "/effects/marquee");
    await pickPreset(page, "Slow train");
    await expectCode(page, '<Marquee label="Customer logos" preset="slow-train">');
    expect(query(page).toString()).toBe("preset=slow-train");
    await expect(stage(page).locator("[data-slot=marquee]")).toHaveAttribute("style", /\* 9\)/);

    const reverse = panel(page).getByRole("switch", { name: "Reverse" });
    await reverse.click();
    await expect(preset(page)).toHaveText("Custom");
    await expectCode(page, '<Marquee label="Customer logos" preset="slow-train" reverse>');
    expect(query(page).toString()).toBe("preset=slow-train&reverse=true");
    await reverse.click();
    await expect(preset(page)).toHaveText("Slow train");

    await panel(page).getByRole("button", { name: "Reset" }).click();
    await expect(preset(page)).toHaveText("Procession");
    await expectCode(page, '<Marquee label="Customer logos">');

    await openAnimation(page, "/effects/marquee?preset=slow-train&gap=sm");
    await expect(preset(page)).toHaveText("Custom");
    await expect(panel(page).getByRole("radio", { name: "Small" })).toBeChecked();
    // Another preset, picked from a setup that matches none.
    await pickPreset(page, "Market day");
    await expect(preset(page)).toHaveText("Market day");
    await expect.poll(() => query(page).toString()).toBe("preset=market-day");
    await openAnimation(page, "/effects/marquee?preset=express");
    await expect(preset(page)).toHaveText("Procession");
    await expect.poll(() => query(page).size).toBe(0);
  });

  test("a custom colour from Kolam's colour picker reaches the stage, the code and the address", async ({
    page,
  }) => {
    for (const [path, label, slot] of [
      ["/effects/glow-card", "glow colour", "glow-card"],
      ["/backgrounds/pulli-field", "crest colour", "pulli-field"],
      ["/interactions/kolam-spinner", "colour", "kolam-spinner"],
      ["/interactions/kolam-pattern", "line colour", "kolam-pattern"],
    ] as const) {
      await openAnimation(page, path);
      await customColour(page, label, "#C2410C");
      await expect(stage(page).locator(`[data-slot=${slot}]`)).toHaveAttribute("style", /#c2410c/);
      await page.keyboard.press("Escape");
      await expect(page.getByRole("textbox", { name: "Hex colour" })).toHaveCount(0);
      await expect(preset(page)).toHaveText("Custom");
      await expectCode(page, '="#c2410c"');
      expect([...query(page).values()]).toEqual(["#c2410c"]);
      await onCode(page, (code) =>
        expect(code.getByTestId("share-comment")).toContainText("=%23c2410c"),
      );
      // The address brings it back, and a theme colour replaces it.
      await page.reload();
      const trigger = panel(page).getByRole("button", { name: `Custom ${label}: #C2410C` });
      await expect(trigger).toBeVisible();
      await panel(page)
        .getByRole("radiogroup", { name: new RegExp(`^${label}$`, "i") })
        .getByRole("radio", { name: "Chart 3" })
        .check();
      await expect(trigger).toHaveCount(0);
      await expect.poll(() => [...query(page).values()]).toEqual(["chart-3"]);
    }
  });

  test("the preview follows a colour in the next frame", async ({ page }) => {
    await openAnimation(page, "/effects/glow-card");
    await customColour(page, "glow colour", "#C2410C");
    const frames = await page.evaluate(async () => {
      const card = document.querySelector<HTMLElement>(
        "[data-testid=playground-stage] [data-slot=glow-card]",
      );
      const hue = document.querySelector<HTMLElement>('[role=slider][aria-label="Hue"]');
      if (!card || !hue) return -1;
      const before = card.getAttribute("style");
      hue.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
      for (let frame = 0; frame < 10; frame++) {
        if (card.getAttribute("style") !== before) return frame;
        await new Promise(requestAnimationFrame);
      }
      return 10;
    });
    expect(frames).toBeGreaterThanOrEqual(0);
    expect(frames).toBeLessThanOrEqual(1);
  });

  test("a colour in the address that isn't a plain colour is dropped", async ({ page }) => {
    for (const bad of ["#c2410c;background:red", "url(https://example.com/a.png)", "var(--x)"]) {
      await openAnimation(page, `/effects/glow-card?glow=${encodeURIComponent(bad)}`);
      await expect(preset(page)).toHaveText("Lamp");
      await expect.poll(() => query(page).size).toBe(0);
    }
  });

  test("text over a background keeps 4.5:1 with any custom colour", async ({ page }) => {
    for (const mode of ["light", "dark"]) {
      for (const zone of ["soft", "clear"]) {
        for (const colour of ["#000000", "#ffffff", "#c2410c", "#777777"]) {
          const settings = new URLSearchParams({
            "stage-mode": mode,
            quietZone: zone,
            dotColor: colour,
            crest: colour,
            dotSize: "12",
          });
          await openAnimation(page, `/backgrounds/pulli-field?${settings}`);
          await expect
            .poll(() => leastContrast(page), { message: `${mode} ${zone} ${colour}` })
            .toBeGreaterThanOrEqual(4.5);
        }
      }
    }
  });

  test("shows the frame rate while the stage runs, hidden from screen readers", async ({
    page,
  }) => {
    await openAnimation(page, "/backgrounds/pulli-field");
    const rate = page.getByTestId("frame-rate");
    await expect(rate).toHaveText(/^\d+ fps$/);
    await expect(rate).toHaveAttribute("aria-hidden", "true");
    const [corner, box] = [await rate.boundingBox(), await stage(page).boundingBox()];
    expect((corner?.x ?? 0) + (corner?.width ?? 0)).toBeGreaterThan(
      (box?.x ?? 0) + (box?.width ?? 0) - 20,
    );
  });

  test('"Reduced motion" shows the still frame and the item\'s reduced-motion line on the stage', async ({
    page,
  }) => {
    for (const [path, line] of [
      ["/effects/marquee", "Reduced motion: the items stand still"],
      ["/motion/fade-up", "Reduced motion: "],
      ["/interactions/ripple", "Reduced motion: no ripple plays."],
    ] as const) {
      await openAnimation(page, path);
      await expect(page.getByTestId("stage-reduced-line")).toHaveCount(0);
      await toggleReducedMotion(page);
      await expect(page.getByTestId("stage-reduced-line")).toContainText(line);
      await expect(page.getByTestId("frame-rate")).toHaveCount(0);
    }
    await openAnimation(page, "/effects/marquee?stage-motion=reduced");
    await expect(stage(page).locator("[data-slot=marquee]")).toHaveAttribute("data-still", "");
  });

  for (const mode of ["light", "dark"] as const) {
    test(`has no axe violations with the colour picker open (${mode})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: mode });
      await openAnimation(page, "/effects/glow-card");
      await customColour(page, "glow colour", "#C2410C");
      const results = await new AxeBuilder({ page }).analyze();
      expect(results.violations).toEqual([]);
    });
  }

  test.describe("on a phone", () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

    test("Preset sits at the top of Props in the sheet, and the groups start folded", async ({
      page,
    }) => {
      await openAnimation(page, "/backgrounds/pulli-field");
      await page.getByTestId("customise-button").click();
      const sheet = page.getByTestId("customise-sheet");
      await expect(sheet.getByRole("tab", { name: "Props" })).toHaveAttribute(
        "aria-selected",
        "true",
      );
      await expect(sheet.getByRole("combobox", { name: "Preset" })).toBeVisible();
      const heads = sheet.getByRole("heading", { level: 3 }).getByRole("button");
      await expect(heads).toHaveCount(5);
      for (const head of await heads.all()) {
        await expect(head).toHaveAttribute("aria-expanded", "false");
      }
      const first = await sheet
        .getByTestId("customise-controls")
        .evaluate((list) => list.firstElementChild?.textContent?.startsWith("Preset"));
      expect(first).toBe(true);
      const results = await new AxeBuilder({ page })
        .include("[data-testid=customise-sheet]")
        .analyze();
      expect(results.violations).toEqual([]);
    });
  });

  test("the Style tab keeps its own settings when the preset changes", async ({ page }) => {
    await openAnimation(page, "/effects/marquee?stage-mode=dark");
    await pickPreset(page, "Market day");
    expect(query(page).get("stage-mode")).toBe("dark");
    expect(query(page).get("preset")).toBe("market-day");
    await showRail(page, "Style");
    await expect(stage(page)).toHaveAttribute("data-mode", "dark");
  });
});

/**
 * The least contrast of the sample's two text colours against any dot that can lie under the text:
 * each dot at the strength the quiet zone leaves it, blended over the stage.
 */
function leastContrast(page: Page): Promise<number> {
  return stage(page).evaluate((root) => {
    const canvas = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    const read = (colour: string) => {
      if (!canvas) return [0, 0, 0];
      canvas.fillStyle = colour;
      canvas.fillRect(0, 0, 1, 1);
      return [...canvas.getImageData(0, 0, 1, 1).data].slice(0, 3);
    };
    const luminance = (colour: number[]) => {
      const [r = 0, g = 0, b = 0] = colour.map((channel) => {
        const value = channel / 255;
        return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const contrast = (a: number[], b: number[]) => {
      const [x, y] = [luminance(a), luminance(b)];
      return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
    };
    const ground = read(getComputedStyle(root).backgroundColor);
    const texts = [...root.querySelectorAll<HTMLElement>("[data-quiet] > *")];
    const boxes = texts.map((text) => {
      const range = document.createRange();
      range.selectNodeContents(text);
      return { box: range.getBoundingClientRect(), colour: read(getComputedStyle(text).color) };
    });
    const field = root.querySelector<HTMLElement>("[data-slot=pulli-field]");
    let least = 21;
    for (const dot of field?.querySelectorAll("[aria-hidden] > span") ?? []) {
      const at = dot.getBoundingClientRect();
      const keep = Number((dot as HTMLElement).style.getPropertyValue("--k-quiet") || 1);
      for (const colour of ["--k-dot", "--k-crest"]) {
        const probe = document.createElement("i");
        probe.style.color = `var(${colour})`;
        dot.append(probe);
        const drawn = read(getComputedStyle(probe).color);
        probe.remove();
        const under = ground.map((channel, c) => channel + ((drawn[c] as number) - channel) * keep);
        for (const { box, colour: text } of boxes) {
          const over =
            at.right > box.left &&
            at.left < box.right &&
            at.bottom > box.top &&
            at.top < box.bottom;
          if (over) least = Math.min(least, contrast(text, under));
        }
      }
    }
    return least;
  });
}
