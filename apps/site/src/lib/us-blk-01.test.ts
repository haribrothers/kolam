import { describe, expect, it } from "vitest";
import {
  blockCategories,
  blockCountLabel,
  blockNav,
  blockSection,
  galleryBlocks,
} from "./blocks.ts";
import type { RegistryItem } from "./registry-items.ts";

const item = (name: string, category: string, group: string, more = {}): RegistryItem =>
  ({
    name,
    kind: "block",
    title: name,
    version: "0.1.0",
    status: "stable",
    meta: { category, group, preview: `/preview/${name}`, ...more },
  }) as unknown as RegistryItem;

const items = [
  item("faq-01", "marketing", "cta-faq-footers"),
  item("hero-10", "marketing", "hero-sections"),
  item("hero-02", "marketing", "hero-sections"),
  item("data-table-01", "application", "data-tables"),
  item("order-01", "ecommerce", "orders"),
  item("chat-01", "ai", "conversation"),
  item("steps-01", "ai", "thinking"),
  item("button", "marketing", "hero-sections", {}),
];
// Only blocks count: a component with the same fields is not one.
(items.at(-1) as { kind: string }).kind = "component";

const categories = blockCategories(galleryBlocks(items));
const nav = blockNav(categories);
const lines = (index: number) => nav[index]?.links.map((link) => `${link.label} ${link.count}`);

describe("US-BLK-01 Browse blocks by category", () => {
  it("lists Browse with all blocks and the four topics, then a group per topic", () => {
    expect(nav.map((group) => group.label)).toEqual([
      "Browse",
      "Marketing",
      "Application",
      "eCommerce",
      "AI",
    ]);
    expect(lines(0)).toEqual([
      "All blocks 7",
      "Marketing 3",
      "Application 1",
      "eCommerce 1",
      "AI 2",
    ]);
    expect(lines(1)).toEqual(["Hero sections 2", "CTA, FAQ & footers 1"]);
    expect(lines(4)).toEqual(["Conversation 1", "Thinking & steps 1"]);
  });

  it("makes All blocks the sum of the topics, and each topic the sum of its categories", () => {
    const [all, ...topics] = nav[0]?.links ?? [];
    expect(all?.count).toBe(topics.reduce((sum, topic) => sum + topic.count, 0));
    for (const [index, topic] of topics.entries()) {
      const own = nav[index + 1]?.links ?? [];
      expect(
        own.reduce((sum, link) => sum + link.count, 0),
        topic.label,
      ).toBe(topic.count);
    }
  });

  it("leaves out a topic and a category without a block", () => {
    const few = blockNav(blockCategories(galleryBlocks(items.slice(0, 3))));
    expect(few.flatMap((group) => group.links.map((link) => link.label))).toEqual([
      "All blocks",
      "Marketing",
      "Hero sections",
      "CTA, FAQ & footers",
    ]);
  });

  it("gives every link a page under /blocks with the same blocks behind it", () => {
    for (const link of nav.flatMap((group) => group.links)) {
      if (link.href === "/blocks") continue;
      const section = blockSection(categories, link.href.replace("/blocks/", ""));
      const shown = section?.kind === "category" ? [section.category] : (section?.categories ?? []);
      expect(shown.flatMap((category) => category.blocks).length, link.href).toBe(link.count);
    }
    expect(blockSection(categories, "nothing-here")).toBeUndefined();
  });

  it("orders a category's blocks by number and names an unknown category from its slug", () => {
    expect(categories[0]?.blocks.map((block) => block.name)).toEqual(["hero-02", "hero-10"]);
    expect(categories.find((category) => category.slug === "orders")?.label).toBe("Orders");
  });

  it("says 1 block and 24 blocks", () => {
    expect(blockCountLabel(1)).toBe("1 block");
    expect(blockCountLabel(24)).toBe("24 blocks");
  });
});
