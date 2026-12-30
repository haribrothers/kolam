import AxeBuilder from "@axe-core/playwright";
import { movedLibraryPages } from "../src/lib/motion-library";
import { pickStyle } from "./support/animation-playground";
import { expect, type Locator, type Page, test } from "./support/test";

const stage = (page: Page) => page.getByTestId("playground-stage");
const panel = (page: Page) => page.getByTestId("customise-panel");

async function open(page: Page, path: string) {
  await page.goto(path);
  await expect(page.locator("[data-testid=effect-playground][data-ready]")).toBeVisible();
}

/** The speeds the strip's two tracks play at. */
const rates = (marquee: Locator) =>
  marquee.evaluate((element) =>
    [...element.querySelectorAll(":scope > div:first-of-type > div")].flatMap((track) =>
      track.getAnimations().map((animation) => animation.playbackRate),
    ),
  );

test.describe("US-MOT-47 Moved pages", () => {
  test("every moved page answers 308 at its old address and keeps the query string", async ({
    request,
  }) => {
    for (const [from, to] of Object.entries(movedLibraryPages)) {
      for (const ending of ["", ".md"]) {
        const response = await request.get(`${from}${ending}?glowSize=70&x=1`, { maxRedirects: 0 });
        expect(response.status(), from + ending).toBe(308);
        const location = new URL(response.headers().location ?? "", "http://site.test");
        expect(location.pathname + location.search, from + ending).toBe(
          `${to}${ending}?glowSize=70&x=1`,
        );
        expect((await request.get(`${to}${ending}`)).status(), to + ending).toBe(200);
      }
    }
  });

  test("an old share link opens the renamed item with its settings", async ({ page }) => {
    await open(page, "/effects/spotlight-card?glowSize=70");
    await expect(page).toHaveURL(/\/effects\/glow-card\?glowSize=70$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Glow card");
    await expect(stage(page).locator("[data-slot=glow-card]")).toHaveAttribute(
      "style",
      /--k-glow-size: ?70%/,
    );
  });

  test("llms.txt and the registry index list the new names and addresses only", async ({
    request,
  }) => {
    const llms = await (await request.get("/llms.txt")).text();
    for (const path of [
      "/effects/glow-card.md",
      "/effects/number-roll.md",
      "/backgrounds/pulli-field.md",
      "/interactions/glass-refraction.md",
      "/interactions/kolam-spinner.md",
    ]) {
      expect(llms).toContain(path);
    }
    const old = /spotlight-card|number-ticker|liquid-glass/i;
    expect(llms).not.toMatch(old);
    expect(await (await request.get("/llms-full.txt")).text()).not.toMatch(old);
    for (const name of ["spotlight-card", "number-ticker", "liquid-glass"])
      expect((await request.get(`/r-staging/${name}.json`)).status(), name).not.toBe(200);
  });
});

test.describe("US-MOT-47 Animation menu", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  const pages = [
    ["/motion", "Motion"],
    ["/motion/fade-up", "Motion"],
    ["/effects", "Effects"],
    ["/effects/glow-card", "Effects"],
    ["/backgrounds", "Backgrounds"],
    ["/backgrounds/pulli-field", "Backgrounds"],
    ["/interactions", "Interactions"],
    ["/interactions/ripple", "Interactions"],
  ] as const;

  test("lists the four pages with a line each, and marks the one open on every page under it", async ({
    page,
  }) => {
    for (const [path, name] of pages) {
      await page.goto(path);
      const menu = page
        .getByRole("banner")
        .getByRole("navigation", { name: "Main" })
        .getByRole("button", { name: "Animation" });
      await expect(menu, path).toHaveAttribute("data-current");
      await menu.click();
      for (const label of ["Motion", "Effects", "Backgrounds", "Interactions"]) {
        const link = page.getByRole("link", { name: new RegExp(`^${label} [A-Z].+\\.$`) });
        await expect(link, `${path}: ${label}`).toBeVisible();
        if (label === name) await expect(link, path).toHaveAttribute("aria-current", "page");
        else await expect(link, path).not.toHaveAttribute("aria-current");
      }
    }
  });

  test("an item's breadcrumb and menu belong to its own page", async ({ page }) => {
    for (const [path, trail, all] of [
      ["/backgrounds/pulli-field", ["Backgrounds", "Dots & grids"], "All backgrounds"],
      ["/interactions/kolam-spinner", ["Interactions", "Feedback"], "All interactions"],
      ["/interactions/ripple", ["Interactions", "Component effects"], "All interactions"],
    ] as const) {
      await page.goto(path);
      await expect(
        page.getByRole("navigation", { name: "Breadcrumb" }).getByRole("listitem"),
      ).toHaveText([...trail]);
      const menu = page.getByRole("navigation", { name: trail[0] });
      await expect(menu.getByRole("link", { name: all })).toBeVisible();
      await expect(menu.locator("[aria-current=page]")).toHaveCount(1);
    }
  });
});

test.describe("US-MOT-47 search", () => {
  test("a Motion group lists the items with their page, and Pages the motion pages", async ({
    page,
  }) => {
    await page.goto("/docs/installation");
    await page.keyboard.press("ControlOrMeta+k");
    const dialog = page.getByRole("dialog", { name: "Search Kolam" });
    const field = dialog.getByRole("combobox");
    const option = (name: RegExp) => dialog.getByRole("option", { name });
    await field.fill("glow");
    await expect(dialog.getByRole("group", { name: "Motion" })).toBeVisible();
    await expect(option(/Glow card/)).toContainText("Effects / Cards");
    await field.fill("pulli");
    await expect(option(/Pulli field/)).toContainText("Backgrounds / Dots & grids");
    await field.fill("ripple");
    await expect(option(/^M?Ripple/).first()).toContainText("Interactions / Component effects");
    for (const name of ["Motion", "Effects", "Backgrounds", "Interactions"]) {
      await field.fill(name);
      await expect(
        dialog.getByRole("group", { name: "Pages" }).getByRole("option", { name }),
      ).toBeVisible();
    }
  });
});

test.describe("US-MOT-47 Marquee", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("edges softens both ends, and none leaves them hard", async ({ page }) => {
    await open(page, "/effects/marquee");
    const marquee = stage(page).locator("[data-slot=marquee]");
    const strip = marquee.locator("> div").first();
    const ends = marquee.locator("> [aria-hidden=true]");
    const mask = () => strip.evaluate((element) => getComputedStyle(element).maskImage);
    expect(await mask()).toBe("none");
    await expect(ends).toHaveCount(0);
    const pick = async (name: string) => {
      await panel(page).getByRole("combobox", { name: "Edges" }).click();
      await page.getByRole("option", { name }).click();
    };
    await pick("Fade");
    expect(await mask()).toContain("linear-gradient");
    for (const name of ["Blur", "Glass"]) {
      await pick(name);
      await expect(ends).toHaveCount(2);
      expect(await mask()).toBe("none");
      const [start, end, whole] = [
        await ends.first().boundingBox(),
        await ends.last().boundingBox(),
        await marquee.boundingBox(),
      ];
      expect(start?.x).toBeCloseTo(whole?.x ?? 0, 0);
      expect((end?.x ?? 0) + (end?.width ?? 0)).toBeCloseTo(
        (whole?.x ?? 0) + (whole?.width ?? 0),
        0,
      );
      expect(
        await ends.first().evaluate((element) => getComputedStyle(element).backdropFilter),
      ).toContain("blur(");
    }
  });

  test("scrollBoost speeds the strip up with the page's scroll, then eases it back", async ({
    page,
  }) => {
    await open(page, "/effects/marquee?scrollBoost=true");
    const marquee = stage(page).locator("[data-slot=marquee]");
    await expect(marquee).not.toHaveAttribute("data-paused");
    expect(await rates(marquee)).toEqual([1, 1]);
    const fastest = await marquee.evaluate(async (element) => {
      const track = element.querySelector(":scope > div > div") as HTMLElement;
      let most = 1;
      for (let frame = 0; frame < 20; frame++) {
        if (frame < 5) window.scrollBy({ top: 12, behavior: "instant" });
        await new Promise(requestAnimationFrame);
        most = Math.max(most, track.getAnimations()[0]?.playbackRate ?? 1);
      }
      return most;
    });
    expect(fastest).toBeGreaterThan(1.2);
    expect(fastest).toBeLessThanOrEqual(4);
    await expect.poll(() => rates(marquee)).toEqual([1, 1]);
  });

  const at = (marquee: Locator) =>
    marquee.evaluate(
      (element) =>
        new DOMMatrix(getComputedStyle(element.querySelector("[data-track]") as Element).transform)
          .e,
    );

  test("bend draws the photos over the real ones, and only then shows its controls", async ({
    page,
  }) => {
    await open(page, "/effects/marquee");
    const slider = panel(page).getByRole("slider", { name: "Bend" });
    await expect(slider).toHaveCount(0);
    await panel(page).getByRole("combobox", { name: "Edges" }).click();
    await page.getByRole("option", { name: "Bend" }).click();
    await expect(slider).toBeVisible();
    await expect(page.getByRole("radiogroup", { name: "Sample content" })).toHaveCount(0);
    const marquee = stage(page).locator("[data-slot=marquee]");
    // Picking an option can scroll the page past the stage, where the strip rests undrawn.
    await marquee.scrollIntoViewIfNeeded();
    await expect(marquee).toHaveAttribute("data-drawn", "");
    const drawing = marquee.locator("canvas");
    await expect(drawing).toBeVisible();
    // The drawing reaches above and below the row, where the ends bend to.
    const [row, sheet] = [await marquee.boundingBox(), await drawing.boundingBox()];
    expect(sheet?.height).toBeGreaterThan((row?.height ?? 0) * 1.5);
    await expect(marquee.getByRole("img", { name: "Mountains at dawn" })).toHaveCount(1);
  });

  test("drag takes the strip along, and it glides on when it is flung", async ({ page }) => {
    await open(page, "/effects/marquee?preset=river-bend");
    const marquee = stage(page).locator("[data-slot=marquee]");
    await expect(marquee).toHaveAttribute("data-drawn", "");
    const box = await marquee.boundingBox();
    if (!box) throw new Error("no marquee");
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    await page.mouse.move(x, y);
    // It rests under the pointer.
    await expect
      .poll(() =>
        marquee
          .locator("[data-track]")
          .evaluate((track) => getComputedStyle(track).animationPlayState),
      )
      .toBe("paused");
    const before = await at(marquee);
    await page.mouse.down();
    await page.mouse.move(x - 60, y, { steps: 4 });
    expect(await at(marquee)).toBeCloseTo(before - 60, 0);
    await page.mouse.up();
    await marquee.focus();
    const held = await at(marquee);
    await page.keyboard.press("ArrowLeft");
    await expect.poll(() => at(marquee)).toBeLessThan(held - 40);
  });

  test("ignores the scroll with reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page, "/effects/marquee?scrollBoost=true");
    const marquee = stage(page).locator("[data-slot=marquee]");
    await expect(marquee).toHaveAttribute("data-still", "");
    await page.mouse.wheel(0, 200);
    expect(await rates(marquee)).toEqual([]);
  });
});

test.describe("US-MOT-47 Pulli field", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });
  const field = (page: Page) => stage(page).locator("[data-slot=pulli-field]");

  /** The contrast of the sample's words with the most any dot under them can darken the ground. */
  const worstContrast = (page: Page) =>
    field(page).evaluate((element) => {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 1;
      const context = canvas.getContext("2d", { willReadFrequently: true });
      if (!context) throw new Error("no canvas");
      const read = (color: string) => {
        context.clearRect(0, 0, 1, 1);
        context.fillStyle = color;
        context.fillRect(0, 0, 1, 1);
        return [...context.getImageData(0, 0, 1, 1).data].slice(0, 3);
      };
      const luminance = (color: number[]) => {
        const [r = 0, g = 0, b = 0] = color.map((channel) => {
          const value = channel / 255;
          return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const contrast = (a: number[], b: number[]) => {
        const [x, y] = [luminance(a), luminance(b)];
        return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
      };
      const token = (name: string) => {
        const probe = document.createElement("i");
        probe.style.color = `var(${name})`;
        element.append(probe);
        const color = read(getComputedStyle(probe).color);
        probe.remove();
        return color;
      };
      let ground = element as HTMLElement | null;
      while (
        ground &&
        /^(rgba\(0, 0, 0, 0\)|transparent)$/.test(getComputedStyle(ground).backgroundColor)
      )
        ground = ground.parentElement;
      const base = read(ground ? getComputedStyle(ground).backgroundColor : "white");
      const words = [...element.querySelectorAll("[data-quiet] > *")];
      const colors = ["--accent", "--faint-foreground"].map(token);
      let worst = 21;
      for (const word of words) {
        const text = read(getComputedStyle(word).color);
        const box = word.getBoundingClientRect();
        for (const dot of element.querySelectorAll<HTMLElement>("[aria-hidden] > span")) {
          const at = dot.getBoundingClientRect();
          if (
            at.right < box.left ||
            at.left > box.right ||
            at.bottom < box.top ||
            at.top > box.bottom
          )
            continue;
          const opacity = Number(getComputedStyle(dot).opacity);
          for (const color of colors) {
            const under = base.map((c, i) => c + ((color[i] ?? 0) - c) * opacity);
            worst = Math.min(worst, contrast(text, under));
          }
        }
      }
      return worst;
    });

  for (const scheme of ["light", "dark"] as const) {
    test(`keeps the words on top at 4.5:1 or more, and full strength away from them (${scheme})`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await open(page, "/backgrounds/pulli-field?columns=31&rows=21&dotSize=12");
      expect(await worstContrast(page)).toBeGreaterThanOrEqual(4.5);
      const corner = field(page).locator("[aria-hidden] > span").first();
      expect(await corner.evaluate((dot) => getComputedStyle(dot).opacity)).toBe("1");
      await pickStyle(page, scheme === "dark" ? "Light" : "Dark");
      await expect.poll(() => worstContrast(page)).toBeGreaterThanOrEqual(4.5);
    });
  }

  test("offers the shapes, the effect, the click ripple and the quiet zone", async ({ page }) => {
    await open(page, "/backgrounds/pulli-field");
    const dot = field(page).locator("[aria-hidden] > span").first();
    const controls = page.getByTestId("customise-controls");
    for (const label of [
      "Shape",
      "Effect",
      "Quiet zone",
      "Quiet padding",
      "Quiet feather",
      "Quiet shape",
    ])
      await expect(controls.getByText(label, { exact: true }).first()).toBeVisible();
    // "Off, unprotected" is too long for a segment, so the choice is a select.
    await expect(controls.getByRole("combobox", { name: "Quiet zone" })).toHaveText("Soft");
    for (const [query, check] of [
      ["shape=line", (box: DOMRect) => box.height > box.width * 4],
      ["shape=slat", (box: DOMRect) => box.width > box.height * 4],
      ["shape=square", (box: DOMRect) => Math.abs(box.width - box.height) < 1],
    ] as const) {
      await open(page, `/backgrounds/pulli-field?${query}&crest=faint-foreground`);
      const size = await dot.evaluate((element) => {
        const { offsetWidth: width, offsetHeight: height } = element as HTMLElement;
        return { width, height } as DOMRect;
      });
      expect(check(size), query).toBe(true);
    }
    await open(page, "/backgrounds/pulli-field?shape=glyph");
    expect((await dot.textContent())?.length).toBe(1);

    await open(page, "/backgrounds/pulli-field");
    const protectedContrast = await worstContrast(page);
    await open(page, "/backgrounds/pulli-field?clickRipple=true&quietZone=off");
    await expect(panel(page)).toContainText("Text over this background may be hard to read.");
    // Full-strength dots sit behind the words again.
    await expect.poll(() => worstContrast(page)).toBeLessThan(protectedContrast - 1);
    const box = await field(page).boundingBox();
    await page.mouse.click((box?.x ?? 0) + 20, (box?.y ?? 0) + 20);
    await expect(field(page)).toHaveAttribute("data-tap", "a");
    expect(
      await dot.evaluate((element) =>
        element.getAnimations().map((animation) => (animation as CSSAnimation).animationName),
      ),
    ).toContain("kolam-pulli-tap-a");
  });

  for (const scheme of ["light", "dark"] as const) {
    test(`the three pages and a background's page have no axe violations (${scheme})`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: scheme });
      for (const path of ["/backgrounds", "/interactions", "/backgrounds/pulli-field"]) {
        await page.goto(path);
        const results = await new AxeBuilder({ page }).analyze();
        expect(results.violations, path).toEqual([]);
      }
    });
  }
});
