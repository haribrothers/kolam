"use client";

import { useState } from "react";
import { type TreeItem, TreeView, type TreeViewProps } from ".";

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
  {
    id: "docs",
    label: "docs",
    children: [
      { id: "intro.mdx", label: "intro.mdx" },
      { id: "theming.mdx", label: "theming.mdx" },
    ],
  },
  // An empty children list: the folder loads what is inside when it first opens.
  { id: "registry", label: "registry", children: [] },
  { id: "package.json", label: "package.json" },
];

function loadRegistry(id: string): Promise<TreeItem[]> {
  return new Promise((resolve) =>
    setTimeout(
      () =>
        resolve([
          { id: `${id}/index.json`, label: "index.json" },
          { id: `${id}/button.json`, label: "button.json" },
        ]),
      800,
    ),
  );
}

const exportable: TreeItem[] = [
  {
    id: "themes",
    label: "themes",
    children: [
      { id: "saffron", label: "saffron" },
      { id: "indigo", label: "indigo" },
      { id: "lotus", label: "lotus" },
    ],
  },
  {
    id: "kits",
    label: "kits",
    children: [
      { id: "invoices", label: "invoices" },
      { id: "settings", label: "settings" },
    ],
  },
];

export function TreeViewDemo(preview: Partial<TreeViewProps>) {
  const [selected, setSelected] = useState(["button.tsx"]);
  const [ticked, setTicked] = useState(["indigo"]);
  return (
    <div className="flex max-w-xs flex-col gap-8">
      <section className="flex flex-col gap-2">
        <h2 id="files-label" className="font-medium text-sm">
          Files
        </h2>
        <TreeView
          aria-labelledby="files-label"
          items={files}
          defaultExpanded={["src", "components"]}
          selected={selected}
          onSelectedChange={setSelected}
          loadChildren={loadRegistry}
          {...preview}
        />
        <p className="text-muted-foreground text-xs">Selected: {selected.join(", ")}</p>
      </section>
      <section className="flex flex-col gap-2">
        <h2 id="export-label" className="font-medium text-sm">
          Export
        </h2>
        <TreeView
          aria-labelledby="export-label"
          items={exportable}
          defaultExpanded={["themes"]}
          checkboxes
          selected={ticked}
          onSelectedChange={setTicked}
        />
        <p className="text-muted-foreground text-xs">Ticked: {ticked.join(", ") || "none"}</p>
      </section>
    </div>
  );
}
