import { expect, test } from "@playwright/test";
import { docsRoutes, layoutFaults, openSettled, shard, sweepWidths } from "./support/layout-sweep";

// Every docs route at a phone, tablet, small laptop and desktop width: the page never scrolls
// sideways, no text or control is cut off, and every block stays inside the content column.
// The routes come from the build itself, so a new page is swept without a change here.
const shards = 6;

/** The docs pages' content column: a content page's main, or a component page's main. */
const column = "main";

for (const width of sweepWidths) {
  test.describe(`US-SITE-11 docs layout at ${width} px`, () => {
    test.use({ viewport: { width, height: 900 } });

    for (let index = 0; index < shards; index++) {
      test(`docs routes, part ${index + 1} of ${shards}`, async ({ page }) => {
        test.setTimeout(600_000);
        const routes = shard(await docsRoutes(page), index, shards);
        expect(routes.length).toBeGreaterThan(0);
        const faults: string[] = [];
        for (const route of routes) {
          await openSettled(page, route);
          for (const fault of await layoutFaults(page, column)) faults.push(`${route}: ${fault}`);
        }
        expect(faults, faults.join("\n")).toEqual([]);
      });
    }
  });
}

test.describe("US-SITE-11 docs code goes through the docs code block", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  for (let index = 0; index < shards; index++) {
    test(`no docs page draws its own pre or copy button, part ${index + 1} of ${shards}`, async ({
      page,
    }) => {
      test.setTimeout(600_000);
      const routes = shard(await docsRoutes(page), index, shards);
      const faults: string[] = [];
      for (const route of routes) {
        await openSettled(page, route);
        const found = await page.evaluate(() => {
          const inBlock = (el: Element) => el.closest('[data-slot="code-block"]') !== null;
          // A picture of a screen (role="img"), such as the merge view, is not code to copy.
          const own = Array.from(document.querySelectorAll("main pre")).filter(
            (pre) => !inBlock(pre) && !pre.closest('[role="img"]'),
          );
          // Copy buttons for code: the page's own actions (Copy page, Copy prompt, Copy as
          // Markdown) copy the page or a prompt, not a code sample.
          const pageActions = /^(Copy page|Copy prompt|Copy as Markdown)/;
          const copies = Array.from(document.querySelectorAll("main button")).filter((button) => {
            const name = (button.getAttribute("aria-label") ?? button.textContent ?? "").trim();
            return /^Copy\b/.test(name) && !pageActions.test(name) && !inBlock(button);
          });
          return [
            ...own.map((pre) => `its own <pre> "${(pre.textContent ?? "").trim().slice(0, 40)}"`),
            ...copies.map(
              (button) =>
                `a copy button outside a code block "${(button.getAttribute("aria-label") ?? button.textContent ?? "").trim()}"`,
            ),
          ];
        });
        for (const fault of found) faults.push(`${route}: ${fault}`);
      }
      expect(faults, faults.join("\n")).toEqual([]);
    });
  }

  test("shell fences are terminal blocks whose Copy leaves out the prompt", async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/docs/installation");
    const block = page
      .locator('[data-slot="code-block"][data-variant="terminal"]')
      .filter({ hasText: "npx kolamui add button dialog" });
    await expect(block).toBeVisible();
    await expect(block).toContainText("$ npx kolamui add button dialog");
    await block.getByRole("button", { name: "Copy code" }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      "npx kolamui add button dialog",
    );
  });
});
