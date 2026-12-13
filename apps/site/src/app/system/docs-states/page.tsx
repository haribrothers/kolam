import type { Root } from "fumadocs-core/page-tree";
import type { Metadata } from "next";
import { ComponentIndex } from "@/components/components-docs/component-index";
import { DocsSidebar } from "@/components/docs/docs-sidebar";
import { PageHeader } from "@/components/docs/page-header";
import { type IndexEntry, visibleChips } from "@/lib/components/index-model";
import type { Release } from "@/lib/release";

export const metadata: Metadata = {
  title: "Docs release states · Kolam",
  robots: { index: false },
};

const tree: Root = {
  name: "Docs",
  children: [
    { type: "separator", name: "Components" },
    { type: "page", name: "Button", url: "/docs/button", $ref: "button.mdx" },
    { type: "page", name: "Data table", url: "/docs/data-table", $ref: "data-table.mdx" },
  ],
};

const releases: Record<string, Release> = {
  "/docs/button": "stable",
  "/docs/data-table": "preview",
};

/** Two index cards: one for a component still in preview, one for a stable component. */
const cards: IndexEntry[] = [
  {
    name: "table",
    title: "Table",
    category: "data-display",
    keywords: [],
    radix: true,
    isNew: false,
    libraries: [],
    preview: true,
  },
  {
    name: "badge",
    title: "Badge",
    category: "data-display",
    keywords: [],
    radix: true,
    isNew: false,
    libraries: [],
    preview: false,
  },
];

/**
 * Internal: how a preview docs page, a preview sidebar entry and a preview card of the component
 * index look, next to stable ones.
 */
export default function DocsStatesPage() {
  return (
    <div className="flex min-h-dvh gap-12 bg-background p-8">
      <aside className="w-docs-nav-width shrink-0">
        <DocsSidebar tree={tree} releases={releases} />
      </aside>
      <main className="flex max-w-prose flex-col gap-16">
        <PageHeader
          breadcrumb={[{ label: "Docs", href: "/docs" }, { label: "Components" }]}
          title="Data table"
          description="A table with sorting, filtering, column visibility and row selection."
          release="preview"
        />
        <PageHeader
          breadcrumb={[{ label: "Docs", href: "/docs" }, { label: "Components" }]}
          title="Button"
          description="Starts an action."
          release="stable"
        />
        <section aria-label="Component index cards" className="flex flex-col gap-4">
          <ComponentIndex
            heading={
              <h2 className="font-semibold text-foreground text-xl">Component index cards</h2>
            }
            entries={cards}
            chips={visibleChips(cards)}
          />
        </section>
      </main>
    </div>
  );
}
