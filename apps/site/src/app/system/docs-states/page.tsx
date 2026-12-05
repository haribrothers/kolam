import type { Root } from "fumadocs-core/page-tree";
import type { Metadata } from "next";
import { DocsSidebar } from "@/components/docs/docs-sidebar";
import { PageHeader } from "@/components/docs/page-header";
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

/** Internal: how a preview docs page and a preview sidebar entry look, next to a stable one. */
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
      </main>
    </div>
  );
}
