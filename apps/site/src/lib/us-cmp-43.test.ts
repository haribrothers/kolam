import { fileURLToPath } from "node:url";
import { type ComponentDoc, readComponentDocs } from "@internal/registry-build/component-docs";
import { componentNames } from "@internal/ui/names";
import { beforeAll, describe, expect, it } from "vitest";
import { indexEntries } from "./components/index-model";
import { componentPagesFor } from "./components/page-data";

const uiSrc = fileURLToPath(new URL("../../../../packages/ui/src", import.meta.url));
const today = new Date("2026-12-06T00:00:00Z");

let docs: (ComponentDoc & { installNote: string; prompt: string })[];

beforeAll(async () => {
  docs = (await readComponentDocs(uiSrc)).map((doc) => ({ ...doc, installNote: "", prompt: "" }));
}, 120_000);

const stagingIndex = (names: readonly string[]) =>
  names.map((name) => ({ name, kind: "component" as const, status: "internal" as const }));

describe("US-CMP-43 Build every component page from one template", () => {
  it("gives every component folder a page, and every one with a category an index card", () => {
    const pages = componentPagesFor(docs, stagingIndex(componentNames), today);
    expect(pages.map((page) => page.name).sort()).toEqual([...componentNames].sort());
    const cards = indexEntries(pages).map((entry) => entry.name);
    for (const page of pages) {
      if (page.category) expect(cards, page.name).toContain(page.name);
      else expect(cards, page.name).not.toContain(page.name);
    }
  });

  it("gives a component new to the registry a page and a card with no page file", () => {
    const dialog = docs.find((doc) => doc.name === "dialog");
    if (!dialog) throw new Error("no dialog");
    const added = { ...dialog, name: "status-pill", title: "Status pill" };
    const pages = componentPagesFor([...docs, added], stagingIndex(["status-pill"]), today);
    expect(pages.map((page) => page.name)).toEqual(["status-pill"]);
    expect(indexEntries(pages).map((entry) => entry.title)).toEqual(["Status pill"]);
  });
});
