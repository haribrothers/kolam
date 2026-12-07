import type { Root } from "fumadocs-core/page-tree";
import { describe, expect, it } from "vitest";
import { neighbours } from "./page-tree";

const page = (name: string, url: string) => ({
  type: "page" as const,
  name,
  url,
  $ref: `${url}.mdx`,
});

const tree: Root = {
  name: "Docs",
  children: [
    page("kolam.json", "/docs/kolam-json"),
    {
      type: "folder",
      name: "CLI",
      index: page("CLI", "/docs/cli"),
      children: [page("kolam init", "/docs/cli/init")],
    },
    page("Merging updates", "/docs/merging-updates"),
    page("Migrate from shadcn/ui", "/docs/migrate-from-shadcn"),
  ],
};

describe("US-CLI-50", () => {
  it("Previous on Merging updates is CLI, not the page nested inside it", () => {
    const { previous, next } = neighbours(tree, "/docs/merging-updates");
    expect(previous?.name).toBe("CLI");
    expect(next?.name).toBe("Migrate from shadcn/ui");
  });

  it("inside the folder, Previous and Next still follow sidebar order", () => {
    expect(neighbours(tree, "/docs/cli").next?.name).toBe("kolam init");
    const nested = neighbours(tree, "/docs/cli/init");
    expect(nested.previous?.name).toBe("CLI");
    expect(nested.next?.name).toBe("Merging updates");
  });
});
