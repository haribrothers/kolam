import type { BuiltInIconPackId } from "@kolamui/icons/data";
import { describe, expect, it } from "vitest";
import { loadPackSet, packSetSizes, searchPackIcons } from "./icon-pack-sets";
import { moveInGrid } from "./search";

const packs = Object.keys(packSetSizes) as BuiltInIconPackId[];

// A pack's whole set is a large module; loading one on a busy machine takes a few seconds.
describe("US-SITE-37 Search a whole icon pack from the dialog", { timeout: 60_000 }, () => {
  it.each(packs)("says how big the %s set is before it loads", async (pack) => {
    const set = await loadPackSet(pack);
    expect(set.icons.length).toBe(packSetSizes[pack]);
  });

  it("matches pack names by plain text over the loaded set", async () => {
    const set = await loadPackSet("lucide");
    const found = searchPackIcons("arrow", set.icons);
    expect(found.length).toBeGreaterThan(20);
    expect(found.every((icon) => icon.name.includes("arrow"))).toBe(true);
  });

  it("moves through the grid with the arrow keys, eight to a row, across both sections", () => {
    const sizes = [4, 20];
    expect(moveInGrid(0, "ArrowRight", sizes, 8)).toBe(1);
    expect(moveInGrid(3, "ArrowRight", sizes, 8)).toBe(4);
    expect(moveInGrid(4, "ArrowLeft", sizes, 8)).toBe(3);
    expect(moveInGrid(0, "ArrowLeft", sizes, 8)).toBe(0);
    expect(moveInGrid(23, "ArrowRight", sizes, 8)).toBe(23);
    // ↓ from the Kolam row goes to the same column of the pack's first row.
    expect(moveInGrid(2, "ArrowDown", sizes, 8)).toBe(6);
    // ↓ and ↑ inside the pack move a row.
    expect(moveInGrid(4, "ArrowDown", sizes, 8)).toBe(12);
    expect(moveInGrid(12, "ArrowUp", sizes, 8)).toBe(4);
    // ↑ from the pack's first row goes back to the Kolam row, at most its last tile.
    expect(moveInGrid(10, "ArrowUp", sizes, 8)).toBe(3);
    // ↓ on a row above a short last row lands on its last tile.
    expect(moveInGrid(15, "ArrowDown", sizes, 8)).toBe(23);
    expect(moveInGrid(-1, "ArrowDown", sizes, 8)).toBe(0);
    expect(moveInGrid(0, "ArrowDown", [], 8)).toBe(-1);
  });
});
