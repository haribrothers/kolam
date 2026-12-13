import { expect, type Page, test } from "@playwright/test";
import { captureInitOutputs } from "../scripts/init-output";
import { initRun } from "../src/lib/init-run";

const demo = (page: Page) => page.getByRole("application", { name: "kolam init demo" });
const rail = (page: Page) => page.getByRole("list", { name: "kolam init steps" });
const writes = (page: Page) => page.getByTestId("init-writes");
const fileRows = (page: Page) => writes(page).locator('[data-slot="item"]:visible');
const kolamJsonCode = (page: Page) => page.getByTestId("init-kolam-json").locator("pre");

/** Opens a tab of "What it writes": Files or kolam.json. */
const openTab = (page: Page, name: "Files" | "kolam.json") =>
  writes(page).getByRole("tab", { name }).click();

/** The kolam.json tab's file, read with the tab open. */
async function kolamJson(page: Page) {
  await openTab(page, "kolam.json");
  return kolamJsonCode(page);
}

test.describe("US-CLI-06 Try init on the CLI docs page", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test.beforeEach(async ({ page }) => {
    await page.goto("/docs/cli/init");
    await expect(page.getByRole("heading", { level: 1, name: "kolam init" })).toBeVisible();
  });

  test("shows what a fresh run of kolam init prints and writes", async ({ page }) => {
    const run = initRun(await captureInitOutputs());
    const steps = rail(page).getByRole("listitem");
    await expect(steps).toHaveCount(8);
    await expect(steps.nth(0)).toContainText("Check project");
    await expect(steps.nth(0)).toContainText(run.framework);
    await expect(rail(page).locator('[aria-current="step"]')).toContainText("Primitives");
    for (const [i, name] of ["Theme", "Look", "Fonts", "Icons", "Layout", "AI tools"].entries()) {
      await expect(steps.nth(i + 2)).toContainText(name);
      await expect(steps.nth(i + 2)).toContainText(String(i + 3));
    }
    for (const line of run.checks) await expect(demo(page)).toContainText(line);

    // The Files tab lists what the run wrote, the MCP config included.
    await expect(writes(page).getByRole("tab", { name: "Files" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await expect(page.getByTestId("init-files-state")).toHaveText("Will write");
    await expect(fileRows(page)).toHaveCount(run.files.length);
    for (const [i, file] of run.files.entries()) {
      await expect(fileRows(page).nth(i)).toContainText(file.path);
      await expect(fileRows(page).nth(i)).toContainText(file.label);
      await expect(fileRows(page).nth(i)).toContainText(file.status);
    }
    expect(run.files.map((file) => file.path)).toContain(".mcp.json");
    await expect(
      fileRows(page).filter({ hasText: ".mcp.json" }).getByText("Kolam MCP server"),
    ).toBeVisible();

    await page.getByRole("button", { name: /Accept defaults/ }).click();
    expect(JSON.parse((await (await kolamJson(page)).textContent()) ?? "")).toEqual(
      JSON.parse(run.kolamJson),
    );
    const shown = (text: string[]) => text.map((line) => line.trimEnd()).filter(Boolean);
    const result = await page.getByTestId("init-result").locator("> div").allTextContents();
    expect(shown(result)).toEqual(shown(run.after));
  });

  test("shows each step's flag under its name in mono", async ({ page }) => {
    const steps = rail(page).getByRole("listitem");
    const flags: [number, string | null][] = [
      [1, "--primitives radix"],
      [2, "--theme <name>"],
      [3, "--look glass"],
      [4, "--font fraunces/inter/jetbrains-mono"],
      [5, null],
      [6, "--layout inset"],
      [7, "--no-ai"],
    ];
    for (const [i, flag] of flags) {
      const caption = steps.nth(i).locator('[data-slot="stepper-description"]');
      if (!flag) {
        await expect(caption).toHaveCount(0);
        continue;
      }
      await expect(caption).toHaveText(flag);
      const title = await steps.nth(i).locator('[data-slot="stepper-title"]').boundingBox();
      const under = await caption.boundingBox();
      expect(under?.y ?? 0).toBeGreaterThanOrEqual((title?.y ?? 0) + (title?.height ?? 0) - 1);
      expect(await caption.evaluate((el) => getComputedStyle(el).fontFamily)).toMatch(/mono/i);
    }
  });

  test("answers a prompt from the keyboard", async ({ page }) => {
    await demo(page).focus();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(rail(page).locator('[aria-current="step"]')).toContainText("Theme");
    await expect(demo(page)).toContainText("Radix UI");
    // Escape goes back a step.
    await page.keyboard.press("Escape");
    await expect(rail(page).locator('[aria-current="step"]')).toContainText("Primitives");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(await kolamJson(page)).toContainText('"primitives": "radix"');
  });

  test("the Look step offers the five looks and writes the chosen one", async ({ page }) => {
    await demo(page).focus();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Enter");
    await expect(rail(page).locator('[aria-current="step"]')).toContainText("Look");
    await expect(demo(page)).toContainText("? Which look should components have?");
    const options = demo(page).getByRole("list", { name: "Which look should components have?" });
    await expect(options.getByRole("listitem")).toHaveText([
      /flat\s*Solid surfaces, quiet borders/,
      /glass\s*Frosted surfaces over colour/,
      /brutal\s*Hard edges, thick outlines/,
      /material\s*Soft depth and filled fields/,
      /enterprise\s*Dense and square, for data-heavy apps/,
    ]);
    await expect(options.locator('li[aria-current="true"]')).toContainText("flat");
    await expect(await kolamJson(page)).not.toContainText('"look"');
    await demo(page).focus();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(rail(page).locator('[aria-current="step"]')).toContainText("Fonts");
    await expect(kolamJsonCode(page)).toContainText('"look": "glass"');
  });

  test("the Fonts step offers seven pairings by their ids, three with a note, and Other, and writes the chosen fonts", async ({
    page,
  }) => {
    await demo(page).focus();
    for (let i = 0; i < 3; i++) await page.keyboard.press("Enter");
    await expect(rail(page).locator('[aria-current="step"]')).toContainText("Fonts");
    await expect(demo(page)).toContainText("? Fonts for headings, body and code");
    const options = demo(page).getByRole("list", { name: "Fonts for headings, body and code" });
    await expect(options.getByRole("listitem")).toHaveText([
      /Kolam\s*geist\/geist\/geist-mono\s*default · neutral, compact$/,
      /Editorial\s*fraunces\/inter\/jetbrains-mono$/,
      /Plex\s*ibm-plex-serif\/ibm-plex-sans\/ibm-plex-mono/,
      /Source\s*source-serif-4\/source-sans-3\/source-code-pro/,
      /Product\s*manrope\/manrope\/jetbrains-mono$/,
      /Devanagari\s*noto-serif-devanagari\/mukta\/jetbrains-mono\s*Hindi, Marathi$/,
      /Tamil\s*anek-tamil\/hind-madurai\/geist-mono\s*Tamil$/,
      /Other\s*pick on kolamui\.com\/type, then pass --font/,
    ]);
    await expect(options.locator('li[aria-current="true"]')).toContainText("Kolam");
    // The notes line up in a column of their own after the ids.
    const notes = options.locator("[data-slot=option-note]");
    await expect(notes).toHaveText(["default · neutral, compact", "Hindi, Marathi", "Tamil"]);
    const noteLefts = await notes.evaluateAll((notes) =>
      notes.map((note) => Math.round(note.getBoundingClientRect().left)),
    );
    expect(new Set(noteLefts).size).toBe(1);
    await expect(await kolamJson(page)).not.toContainText('"themeSeed"');
    await demo(page).focus();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(rail(page).locator('[aria-current="step"]')).toContainText("Icons");
    await expect(demo(page)).toContainText("✔ Fonts for headings, body and code · Editorial");
    const json = JSON.parse((await kolamJsonCode(page).textContent()) ?? "");
    expect(json.theme).toBe("local:custom");
    expect(json.themeSeed.font).toEqual({
      heading: "Fraunces",
      sans: "Inter",
      mono: "JetBrains Mono",
    });
    expect(Object.keys(json).indexOf("themeSeed")).toBe(Object.keys(json).indexOf("theme") + 1);
  });

  test("Accept defaults finishes every step and Restart starts over", async ({ page }) => {
    const rows = await fileRows(page).count();
    await page.getByRole("button", { name: /Accept defaults/ }).click();
    await expect(rail(page).locator('[aria-current="step"]')).toHaveCount(0);
    await expect(page.locator("[data-written]")).toHaveCount(rows);
    await expect(page.getByTestId("init-files-state")).toHaveText("Written");
    await expect(await kolamJson(page)).toContainText('"primitives": "base-ui"');

    await page.getByRole("button", { name: "Restart" }).click();
    await expect(rail(page).locator('[aria-current="step"]')).toContainText("Primitives");
    await expect(demo(page).locator('li[aria-current="true"]')).toContainText("Base UI");
    await openTab(page, "Files");
    await expect(fileRows(page)).toHaveCount(rows);
    await expect(page.locator("[data-written]")).toHaveCount(0);

    // A partly finished run restarts too.
    await demo(page).focus();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await page.getByRole("button", { name: "Restart" }).click();
    await expect(demo(page).locator('li[aria-current="true"]')).toContainText("Base UI");
    await expect(await kolamJson(page)).toContainText('"primitives": "base-ui"');
  });

  test("lists all flags in a table, with later ones left out until they ship", async ({ page }) => {
    const flags = page.locator('section[aria-labelledby="kolam-init-flags"]');
    await expect(flags.getByRole("heading", { name: "All flags" })).toBeVisible();
    const table = flags.getByRole("table");
    await expect(table.getByRole("columnheader")).toHaveText(["Flag", "What it skips", "Example"]);
    const rows = table.locator("tbody tr");
    const expected = [
      ["--yes", "Accept every default"],
      ["--primitives radix", "Skip the primitives prompt"],
      ["--look glass", "Use the glass look"],
      ["--layout inset", "Use the inset layout style"],
      ["--font fraunces/inter/jetbrains-mono", "Skip the fonts prompt"],
      ["--no-ai", "Skip AGENTS.md and .mcp.json"],
    ];
    await expect(rows).toHaveCount(expected.length);
    for (const [i, [flag, skips]] of expected.entries()) {
      const cells = rows.nth(i).getByRole("cell");
      await expect(cells).toHaveText([
        flag as string,
        skips as string,
        `npx kolamui@latest init ${flag}`,
      ]);
    }
    await expect(flags).not.toContainText("--template");
    await expect(flags).not.toContainText("--theme");
    // The rail carries no later-phase flag either.
    await expect(rail(page)).not.toContainText("--template");
    await expect(rail(page)).not.toContainText("<link>");
    const note = page.getByText(
      "Already set up? init stops and points you to kolam doctor instead of overwriting anything.",
    );
    await expect(note).toBeVisible();
    const tableBox = await table.boundingBox();
    const noteBox = await note.boundingBox();
    expect(noteBox?.y ?? 0).toBeGreaterThan((tableBox?.y ?? 0) + (tableBox?.height ?? 0));
  });

  test("All options opens the kolam.json page", async ({ page }) => {
    await openTab(page, "kolam.json");
    await page.getByRole("link", { name: "All options" }).click();
    await expect(page).toHaveURL(/\/docs\/kolam-json$/);
    await expect(page.getByRole("heading", { level: 1, name: "kolam.json" })).toBeVisible();
  });

  test("types nothing out when reduced motion is on", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.reload();
    await demo(page).focus();
    await page.keyboard.press("Enter");
    await expect(rail(page).locator('[aria-current="step"]')).toContainText("Theme");
    await expect(page.locator("[data-typing]")).toHaveCount(0);
  });

  const box = async (page: Page, selector: string) => {
    const found = await page.locator(selector).boundingBox();
    if (!found) throw new Error(`${selector} is not shown`);
    return found;
  };
  const panels = {
    rail: 'ol[aria-label="kolam init steps"]:visible',
    terminal: '[role="application"][aria-label="kolam init demo"]',
    writes: '[data-testid="init-writes"]',
    flags: 'section[aria-labelledby="kolam-init-flags"]',
  };

  /** How far the terminal's output runs past its last line. */
  const spaceUnderLastLine = (page: Page) =>
    page.locator(panels.terminal).evaluate((app) => {
      const lines = app.querySelectorAll("div.whitespace-pre, li");
      const last = lines[lines.length - 1] as HTMLElement;
      const line = Number.parseFloat(getComputedStyle(app).lineHeight);
      return {
        space: app.getBoundingClientRect().bottom - last.getBoundingClientRect().bottom,
        line,
      };
    });

  for (const width of [1024, 1440]) {
    test(`puts the rail, headed Steps, beside the terminal, which sets the row's height, at ${width} px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await expect(page.locator(panels.rail)).toHaveAttribute("data-orientation", "vertical");
      // Only the vertical rail: no horizontal stepper and no separate Flags card above.
      await expect(
        page.locator('ol[aria-label="kolam init steps"][data-orientation="horizontal"]:visible'),
      ).toHaveCount(0);
      // A small "Steps" heading sits above the rail, inside its card.
      const heading = page.getByTestId("init-rail").getByRole("heading", { name: "Steps" });
      await expect(heading).toBeVisible();
      const headingBox = await heading.boundingBox();
      const railList = await box(page, panels.rail);
      expect((headingBox?.y ?? 0) + (headingBox?.height ?? 0)).toBeLessThanOrEqual(railList.y);
      for (const state of ["rest", "finished"]) {
        if (state === "finished") {
          await page.getByRole("button", { name: /Accept defaults/ }).click();
        }
        const railCard = await page
          .locator(panels.rail)
          .evaluate((el) => (el.parentElement as HTMLElement).getBoundingClientRect().toJSON());
        const terminalCard = await page
          .locator(panels.terminal)
          .evaluate((el) => (el.parentElement as HTMLElement).getBoundingClientRect().toJSON());
        // The row is the terminal's height: the rail's column takes no height of its own.
        const row = await page
          .getByTestId("init-rail")
          .evaluate((el) => (el.parentElement as HTMLElement).getBoundingClientRect().toJSON());
        expect(railCard.width).toBeGreaterThan(220);
        expect(railCard.width).toBeLessThan(260);
        expect(railCard.x + railCard.width).toBeLessThan(terminalCard.x);
        expect(Math.abs(railCard.y - terminalCard.y)).toBeLessThanOrEqual(1);
        expect(Math.abs(row.height - terminalCard.height), state).toBeLessThanOrEqual(1);
        expect(railCard.height, state).toBeLessThanOrEqual(terminalCard.height + 1);
        // The rail ends after its last step, with no stretched empty space under it.
        const railSpace = await page.getByTestId("init-rail").evaluate((card) => {
          const steps = card.querySelectorAll('[data-slot="stepper-step"]');
          const last = steps[steps.length - 1] as HTMLElement;
          const padding = Number.parseFloat(getComputedStyle(card).paddingBottom);
          return (
            card.getBoundingClientRect().bottom - last.getBoundingClientRect().bottom - padding
          );
        });
        expect(railSpace, state).toBeLessThanOrEqual(2);
        // Nothing in the rail is cut off.
        expect(
          await page
            .getByTestId("init-rail")
            .evaluate((card) => card.scrollHeight <= card.clientHeight + 1),
          state,
        ).toBe(true);
        const { space, line } = await spaceUnderLastLine(page);
        expect(space, state).toBeLessThanOrEqual(line + 1);
      }
      const terminal = await box(page, panels.terminal);
      const writesBox = await box(page, panels.writes);
      const flags = await box(page, panels.flags);
      expect(writesBox.y).toBeGreaterThan(terminal.y + terminal.height);
      expect(flags.y).toBeGreaterThan(writesBox.y + writesBox.height);
    });
  }

  /**
   * The open panel's height, and the natural height of each tab's content in it (the shown one
   * and the other tab's unseen copy), measured with neither stretched.
   */
  const writesHeights = (page: Page) =>
    writes(page)
      .locator('[role="tabpanel"]:not([hidden])')
      .evaluate((panel) => {
        const cell = panel.firstElementChild as HTMLElement;
        const copies = Array.from(cell.children) as HTMLElement[];
        for (const copy of copies) copy.style.alignSelf = "start";
        const natural = copies.map((copy) => copy.getBoundingClientRect().height);
        for (const copy of copies) copy.style.alignSelf = "";
        return { panel: panel.getBoundingClientRect().height, natural };
      });

  /**
   * Waits until only the open tab's panel is shown and the section's height holds still across
   * two frames apart (the code is highlighted after it first renders), then gives its box.
   */
  async function settledWrites(page: Page) {
    await expect(writes(page).locator('[role="tabpanel"]:not([hidden])')).toHaveCount(1);
    let last = -1;
    await expect
      .poll(async () => {
        const previous = last;
        await page.waitForTimeout(100);
        last = (await box(page, panels.writes)).height;
        return last === previous;
      })
      .toBe(true);
    return box(page, panels.writes);
  }

  test("keeps What it writes as tall as its taller tab, with no empty band, whichever tab is open", async ({
    page,
  }) => {
    for (const width of [390, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      for (const state of ["rest", "finished"]) {
        if (state === "finished") {
          await page.getByRole("button", { name: /Accept defaults/ }).click();
        }
        await openTab(page, "Files");
        await expect(fileRows(page).first()).toBeVisible();
        const files = await settledWrites(page);
        const filesHeights = await writesHeights(page);
        await openTab(page, "kolam.json");
        await expect(kolamJsonCode(page)).toBeVisible();
        const json = await settledWrites(page);
        const jsonHeights = await writesHeights(page);
        const label = `${width} px, ${state}`;
        expect(Math.abs(files.height - json.height), label).toBeLessThanOrEqual(1);
        // The panel is exactly as tall as the taller tab's content: no fixed height, no band.
        for (const { panel, natural } of [filesHeights, jsonHeights]) {
          expect(Math.abs(panel - Math.max(...natural)), label).toBeLessThanOrEqual(1);
        }
      }
      await page.getByRole("button", { name: "Restart" }).click();
    }
  });

  test("shows only the open tab of What it writes to assistive tech", async ({ page }) => {
    await openTab(page, "kolam.json");
    await expect(writes(page).getByRole("link", { name: "All options" })).toHaveCount(1);
    await expect(page.getByTestId("init-kolam-json")).toHaveCount(1);
    await openTab(page, "Files");
    await expect(writes(page).getByRole("link", { name: "All options" })).toHaveCount(0);
    await expect(page.getByTestId("init-files-state")).toHaveCount(1);
  });

  test("shows a row of numbered steps above the terminal below 1024 px", async ({ page }) => {
    for (const width of [390, 768, 1023]) {
      await page.setViewportSize({ width, height: 844 });
      await expect(page.locator(panels.rail)).toHaveAttribute("data-orientation", "horizontal");
      const rail = await box(page, panels.rail);
      const terminal = await box(page, panels.terminal);
      const writesBox = await box(page, panels.writes);
      expect(rail.y + rail.height).toBeLessThanOrEqual(terminal.y);
      expect(writesBox.y).toBeGreaterThan(terminal.y + terminal.height);
      // The current step's name and flag sit beside the numbers.
      await expect(page.getByTestId("init-current-step")).toHaveText(
        /Primitives\s*--primitives radix/,
      );
      // The terminal follows its content, with a floor of 18rem.
      const card = await page
        .locator(panels.terminal)
        .evaluate((el) => (el.parentElement as HTMLElement).getBoundingClientRect().height);
      expect(card).toBeGreaterThanOrEqual(288 - 1);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
        ),
      ).toBe(true);
    }
  });
});
