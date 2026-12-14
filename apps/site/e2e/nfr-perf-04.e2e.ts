import { gzipSync } from "node:zlib";
import { expect, type Page, test } from "@playwright/test";
import { openSearch, searchDialog, searchField } from "./support/search";

/** How much the CPU is slowed for the timed typing, as on the CI runner. */
const cpuSlowdown = 4;
/** Timed runs per kind; the best counts, so one slow frame on a busy machine doesn't decide it. */
const runs = 5;

/**
 * Runs `measure` with the page's CPU slowed `cpuSlowdown` times through the DevTools protocol,
 * and restores full speed after.
 */
async function throttled<T>(page: Page, measure: () => Promise<T>): Promise<T> {
  const session = await page.context().newCDPSession(page);
  await session.send("Emulation.setCPUThrottlingRate", { rate: cpuSlowdown });
  try {
    return await measure();
  } finally {
    await session.send("Emulation.setCPUThrottlingRate", { rate: 1 });
    await session.detach();
  }
}

/**
 * Time from the keystroke that sets the field to `query` until the result rows show `expected`,
 * measured in the page. It starts from a query that finds nothing, so no earlier result can
 * satisfy it.
 */
async function timeTo(page: Page, query: string, expected: string, listbox = "[role=listbox]") {
  await searchField(page).fill("qqqxz");
  await expect(searchDialog(page).locator(listbox).filter({ hasText: expected })).toHaveCount(0);
  return page.evaluate(
    async ({ query, expected, listbox }) => {
      const dialog = document.querySelector('[role="dialog"]');
      const input = dialog?.querySelector<HTMLInputElement>('input[role="combobox"]');
      if (!dialog || !input) return Number.POSITIVE_INFINITY;
      const shows = () =>
        [...dialog.querySelectorAll(listbox)].some((list) => list.textContent?.includes(expected));
      const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
      const start = performance.now();
      const changed = new Promise<number>((resolve) => {
        new MutationObserver(() => {
          if (shows()) resolve(performance.now() - start);
        }).observe(dialog, { childList: true, subtree: true, characterData: true });
      });
      setValue?.call(input, query);
      input.dispatchEvent(new Event("input", { bubbles: true }));
      return changed;
    },
    { query, expected, listbox },
  );
}

/** The best of `runs` timings, each from a fresh keystroke, with the CPU slowed. */
async function bestOf(page: Page, label: string, time: () => Promise<number>) {
  const times = await throttled(page, async () => {
    const each: number[] = [];
    for (let run = 0; run < runs; run++) each.push(await time());
    return each;
  });
  const best = Math.min(...times);
  console.log(
    `${label}: best ${best.toFixed(1)} ms of ${times.map((t) => t.toFixed(1)).join(", ")}`,
  );
  return { best, times };
}

test.describe("NFR-PERF-04 Search answers within 100 ms from a small index", () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test(`shows results of every kind within 100 ms of a keystroke at ${cpuSlowdown}× CPU slowdown`, async ({
    page,
  }) => {
    await openSearch(page);
    // Loads the index once, as the first query does.
    await searchField(page).fill("a");
    await expect(searchDialog(page).getByRole("option").first()).toBeVisible();
    const kinds: [kind: string, query: string, expected: string][] = [
      ["component", "date", "Date picker"],
      ["example", "area interactive", "Charts / Area"],
      ["icon", "arrow", "Icons / Kolam"],
      ["styling", "peacock", "Themes ·"],
      ["docs heading", "glass in detail", "Glass in detail"],
      ["page", "colours", "Pages /"],
    ];
    for (const [kind, query, expected] of kinds) {
      const { best, times } = await bestOf(page, kind, () => timeTo(page, query, expected));
      expect(best, `${kind}: ${times.join(", ")} ms`).toBeLessThan(100);
    }
  });

  // Too slow to time on a shared CI runner, so pull requests skip it and the nightly run has it.
  test(`lists the matching Kolam icons within 100 ms in the Icons scope at ${cpuSlowdown}× CPU slowdown`, {
    tag: "@perf",
  }, async ({ page }) => {
    await openSearch(page);
    await searchField(page).fill("icon:");
    await expect(
      searchDialog(page).getByRole("button", { name: "Remove the Icons filter" }),
    ).toBeVisible();
    await searchField(page).fill("calendar");
    await expect(
      searchDialog(page).getByRole("listbox", { name: "Works in every pack" }),
    ).toBeVisible();
    const { best, times } = await bestOf(page, "icon: Kolam icons", () =>
      timeTo(page, "arrow", "arrow", '[role=listbox][aria-label="Works in every pack"]'),
    );
    expect(best, times.join(", ")).toBeLessThan(100);
  });

  test("serves an index of at most 80 KB gzipped", async ({ request }) => {
    const index = await (await request.get("/api/search")).body();
    expect(index.byteLength).toBeGreaterThan(0);
    expect(gzipSync(index, { level: 9 }).byteLength).toBeLessThanOrEqual(80 * 1024);
  });
});
