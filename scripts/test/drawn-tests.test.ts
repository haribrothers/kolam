import { describe, expect, it } from "vitest";
import { drawnTests, movingItems, reasonsToDraw } from "../checks/drawn-tests.mjs";

const items = movingItems();
const needed = (...files: string[]) => reasonsToDraw(files, items).length > 0;

describe("The browser tests that draw run when something that moves may have changed", () => {
  it("knows the items that move and the ones they are made from or shown with", () => {
    for (const name of ["interactive-grid", "logo-light", "nav-pill", "button", "icon"])
      expect(items.moving, name).toContain(name);
    for (const name of ["data-table", "calendar", "slider"]) {
      expect(items.known, name).toContain(name);
      expect(items.moving, name).not.toContain(name);
    }
  });

  it.each([
    "packages/ui/src/interactive-grid/interactive-grid-spring.engine.ts",
    "packages/ui/src/button/button.tsx",
    "packages/ui/lib/scene-3d/scene.ts",
    "packages/ui/system/pointer-canvas.ts",
    "packages/motion/src/index.ts",
    "packages/tokens/src/index.ts",
    "apps/site/src/components/effects/effects-gallery.tsx",
    "apps/site/content/docs/motion.mdx",
    "apps/site/e2e/us-mot-72-beam-lines.e2e.ts",
    "apps/site/e2e/support/patches.ts",
    "apps/site/playwright.config.ts",
    ".github/workflows/ci.yml",
    ".github/actions/setup/action.yml",
    "pnpm-lock.yaml",
  ])("for %s", (file) => expect(needed(file)).toBe(true));

  it.each([
    "packages/ui/src/data-table/data-table.tsx",
    "packages/ui/src/logo-light/logo-light.test.tsx",
    "packages/ui/blocks/faq-01/faq-01.tsx",
    "packages/cli/src/project/package-manager.ts",
    "templates/next-app/package.json",
    "packages/motion/e2e/us-mot-02.e2e.ts",
    "apps/site/vitest.setup.ts",
    "apps/site/e2e/us-blk-01.e2e.ts",
    "apps/site/content/docs/theming.mdx",
    ".changeset/canary-packages.md",
    "README.md",
  ])("but not for %s", (file) => expect(needed(file)).toBe(false));

  it("for a file or an item it doesn't know, and for one such file among others", () => {
    expect(needed("packages/new/src/index.ts")).toBe(true);
    expect(needed("packages/ui/src/gone-item/gone-item.tsx")).toBe(true);
    expect(needed("README.md", "packages/ui/src/interactive-grid/styles.ts")).toBe(true);
  });

  it("picks the files that draw by their story", () => {
    expect(drawnTests.test("us-mot-28-interactive-grid.e2e.ts")).toBe(true);
    expect(drawnTests.test("us-mot-66-moments.e2e.ts")).toBe(false);
  });
});
