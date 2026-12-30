// @vitest-environment node
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const src = fileURLToPath(new URL("../src/", import.meta.url));
const read = (item: string, file: string) => readFileSync(`${src}${item}/${file}`, "utf8");

/** Every item that puts a canvas on the page. */
const drawn = readdirSync(src).filter(
  (item) =>
    existsSync(`${src}${item}/${item}.tsx`) && read(item, `${item}.tsx`).includes("<canvas"),
);

describe("selecting text beside a drawing", () => {
  it("finds the items that draw on a canvas", () => {
    expect(drawn.length).toBeGreaterThan(40);
    expect(drawn).toContain("star-kolam");
  });

  // Safari lays the selection's blue over a whole canvas when the selection runs past it.
  it.each(drawn)("%s keeps its canvas out of the selection", (item) => {
    expect(read(item, "styles.ts")).toMatch(/\bselect-none\b/);
  });
});
