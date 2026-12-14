"use client";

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
  { id: "package.json", label: "package.json" },
];

/** One TreeView with exactly the props the docs preview sets. */
export function TreeViewPlayground(props: Partial<TreeViewProps>) {
  return (
    <div className="flex w-full max-w-xs flex-col">
      <TreeView
        aria-label="Files"
        items={files}
        defaultExpanded={["src", "components"]}
        {...props}
      />
    </div>
  );
}
