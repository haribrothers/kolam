"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { type TreeItem, TreeView } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      {children}
    </section>
  );
}

/** Marks one row inside with a forced state, since the tree renders its rows itself. */
function Force({
  state,
  row,
  children,
}: {
  state: "data-state-focus" | "data-state-hover";
  row: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    for (const element of ref.current?.querySelectorAll("[role=treeitem]") ?? []) {
      if (element.textContent === row) element.setAttribute(state, "");
    }
  });
  return <div ref={ref}>{children}</div>;
}

const files: TreeItem[] = [
  {
    id: "src",
    label: "src",
    children: [
      {
        id: "components",
        label: "components",
        children: [
          { id: "button.tsx", label: "button.tsx" },
          { id: "card.tsx", label: "card.tsx" },
        ],
      },
      { id: "lib", label: "lib", children: [{ id: "utils.ts", label: "utils.ts" }] },
    ],
  },
];

const docs: TreeItem[] = [
  {
    id: "docs",
    label: "docs",
    children: [
      { id: "intro.mdx", label: "intro.mdx" },
      { id: "theming.mdx", label: "theming.mdx" },
    ],
  },
];

const exportable: TreeItem[] = [
  {
    id: "themes",
    label: "themes",
    children: [
      { id: "saffron", label: "saffron" },
      { id: "indigo", label: "indigo" },
    ],
  },
  { id: "kits", label: "kits", children: [{ id: "invoices", label: "invoices" }] },
];

const never = () => new Promise<TreeItem[]>(() => {});

/** Every state on the Tree view sheet: expanded and selected, focus, hover, loading and checkboxes. */
export function TreeViewStates() {
  return (
    <div className="grid max-w-4xl grid-cols-3 gap-4">
      <Panel label="expanded + selected">
        <TreeView
          aria-label="Files"
          items={files}
          defaultExpanded={["src", "components"]}
          defaultSelected={["button.tsx"]}
        />
      </Panel>
      <Panel label="focus">
        <Force state="data-state-focus" row="intro.mdx">
          <TreeView aria-label="Docs" items={docs} defaultExpanded={["docs"]} />
        </Force>
      </Panel>
      <Panel label="loading children">
        <TreeView
          aria-label="Registry"
          items={[{ id: "registry", label: "registry", children: [] }]}
          defaultExpanded={["registry"]}
          loadChildren={never}
        />
      </Panel>
      <Panel label="hover">
        <Force state="data-state-hover" row="theming.mdx">
          <TreeView aria-label="Docs hover" items={docs} defaultExpanded={["docs"]} />
        </Force>
      </Panel>
      <Panel label="with checkboxes, partly ticked">
        <TreeView
          aria-label="Export"
          items={exportable}
          defaultExpanded={["themes", "kits"]}
          checkboxes
          defaultSelected={["indigo", "invoices", "kits"]}
        />
      </Panel>
      <Panel label="collapsed">
        <TreeView aria-label="Collapsed files" items={files} />
      </Panel>
    </div>
  );
}
