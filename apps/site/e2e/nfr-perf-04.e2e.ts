import { gzipSync } from "node:zlib";
import { expect, type Page, test } from "@playwright/test";
import { openSearch, searchDialog, searchField } from "./support/search";

/**
 * Time from setting the field to `query` until the results show `expected`, measured in the page.
 * It starts from a query that finds nothing, so no earlier result can satisfy it.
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

test.describe("NFR-PERF-04 Search answers within 100 ms from a small index", () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test("shows results of every kind within 100 ms of a keystroke", async ({ page }) => {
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
      // The best of three, so one slow frame on a busy machine doesn't decide it.
      const times = [];
      for (let run = 0; run < 3; run++) times.push(await timeTo(page, query, expected));
      expect(Math.min(...times), `${kind}: ${times.join(", ")} ms`).toBeLessThan(100);
    }
  });

  test("lists the matching Kolam icons within 100 ms in the Icons scope", async ({ page }) => {
    await openSearch(page);
    await searchField(page).fill("icon:");
    await expect(
      searchDialog(page).getByRole("button", { name: "Remove the Icons filter" }),
    ).toBeVisible();
    await searchField(page).fill("calendar");
    await expect(
      searchDialog(page).getByRole("listbox", { name: "Works in every pack" }),
    ).toBeVisible();
    const times = [];
    for (let run = 0; run < 3; run++)
      times.push(
        await timeTo(page, "arrow", "arrow", '[role=listbox][aria-label="Works in every pack"]'),
      );
    expect(Math.min(...times), times.join(", ")).toBeLessThan(100);
  });

  test("serves an index of at most 80 KB gzipped", async ({ request }) => {
    const index = await (await request.get("/api/search")).body();
    expect(index.byteLength).toBeGreaterThan(0);
    expect(gzipSync(index, { level: 9 }).byteLength).toBeLessThanOrEqual(80 * 1024);
  });
});
