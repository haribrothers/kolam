import { describe, expect, it } from "vitest";
import { type BuiltItem, blockFacts } from "../../scripts/gallery-data.ts";
import { type Block, blockDetails, relatedBlocks } from "./blocks.ts";

const item = (name: string, more: Partial<BuiltItem> = {}): BuiltItem => ({
  name,
  kind: "block",
  title: name,
  meta: { preview: `/preview/${name}` },
  ...more,
});
const component = (name: string, primitives: string[]) =>
  item(name, { kind: "component", primitives, meta: {} });

const items = new Map(
  [
    component("button", ["base-ui", "radix"]),
    component("drawer", ["base-ui"]),
    item("csv", { kind: "lib", meta: {} }),
    item("hero-01"),
    item("hero-02"),
    item("chart-line", { meta: { preview: "/data/charts#chart-line" } }),
  ].map((entry) => [entry.name, entry]),
);
const facts = (more: Partial<BuiltItem>) => blockFacts(item("cta-01", more), items);
const withRelated = (...related: string[]) =>
  facts({ meta: { preview: "/preview/cta-01", related } });

describe("US-BLK-09 See what a block uses and related blocks", () => {
  it("records the items and packages of a block, in its own order", () => {
    const found = facts({ uses: ["button", "csv"], packages: ["@kolamui/motion"] });
    expect(found.uses).toEqual(["button", "csv"]);
    expect(found.packages).toEqual(["@kolamui/motion"]);
  });

  it("says a block works on the primitives every component it uses works on", () => {
    expect(facts({ uses: ["button", "csv"] }).primitives).toEqual(["base-ui", "radix"]);
    expect(facts({ uses: ["button", "drawer"] }).primitives).toEqual(["base-ui"]);
    expect(facts({ uses: ["button"], primitives: ["radix"] }).primitives).toEqual(["radix"]);
  });

  it("lists the facts as they read on the page", () => {
    const block = {
      breakpoints: [390, 768, 1280],
      darkMode: true,
      rtl: false,
      updatedAt: "2026-11-24",
    };
    expect(blockDetails(block, ["base-ui", "radix"])).toEqual([
      { name: "Primitives", value: "Base UI · Radix" },
      { name: "Breakpoints", value: "390 · 768 · 1280" },
      { name: "Dark mode", value: "Yes" },
      { name: "RTL", value: "No" },
      { name: "Updated", value: "Nov 24, 2026" },
    ]);
    const names = blockDetails({ ...block, updatedAt: undefined }, []).map(({ name }) => name);
    expect(names).toEqual(["Breakpoints", "Dark mode", "RTL"]);
  });

  it("fails the build for a related block without a page", () => {
    expect(withRelated("hero-01", "hero-02").related).toEqual(["hero-01", "hero-02"]);
    expect(() => withRelated("hero-03")).toThrow(
      "cta-01 lists related block hero-03, which doesn't exist.",
    );
    // An example on a gallery page, or a component, isn't a block with a page.
    expect(() => withRelated("chart-line")).toThrow("which doesn't exist");
    expect(() => withRelated("button")).toThrow("which doesn't exist");
  });

  it("shows up to three related blocks, leaving out one this build doesn't serve", () => {
    const blocks = ["a-01", "b-01", "c-01", "d-01"].map((name) => ({ name }) as Block);
    const names = (list: string[]) => relatedBlocks(blocks, list).map((block) => block.name);
    expect(names(["d-01", "a-01", "b-01", "c-01"])).toEqual(["d-01", "a-01", "b-01"]);
    expect(names(["internal-01", "c-01"])).toEqual(["c-01"]);
    expect(names([])).toEqual([]);
  });
});
