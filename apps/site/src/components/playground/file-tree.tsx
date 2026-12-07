"use client";

import { Button } from "@internal/ui/components/button";
import { Combobox } from "@internal/ui/components/combobox";
import { type TreeItem, TreeView } from "@internal/ui/components/tree-view";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { type SandboxFiles, sortedPaths } from "@/lib/playground/sandbox";

/** The tree of a sandbox's files: App.tsx, then each folder, then the files at the root. */
export function fileTreeItems(files: SandboxFiles): TreeItem[] {
  const root: TreeItem[] = [];
  const folders = new Map<string, TreeItem>();
  for (const file of sortedPaths(files)) {
    const slash = file.lastIndexOf("/");
    if (slash === -1) {
      root.push({ id: file, label: file });
      continue;
    }
    const folder = file.slice(0, slash);
    let node = folders.get(folder);
    if (!node) {
      node = { id: folder, label: folder, children: [] };
      folders.set(folder, node);
      root.push(node);
    }
    node.children?.push({ id: file, label: file.slice(slash + 1) });
  }
  return root;
}

export interface FileTreeProps {
  files: SandboxFiles;
  active: string;
  onOpen: (file: string) => void;
  /** The components "Add component" offers that the sandbox doesn't have yet. */
  addable: { name: string; title: string }[];
  onAdd: (name: string) => Promise<void>;
  className?: string;
}

/** The Files pane: the sandbox's files as a tree, and "+ Add component" below them. */
export function FileTree({ files, active, onOpen, addable, onAdd, className }: FileTreeProps) {
  const labelId = useId();
  const items = useMemo(() => fileTreeItems(files), [files]);
  const folders = useMemo(
    () => items.filter((item) => item.children).map((item) => item.id),
    [items],
  );
  const [expanded, setExpanded] = useState<string[] | null>(null);
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);
  const addButton = useRef<HTMLButtonElement>(null);
  const search = useRef<HTMLDivElement>(null);

  // The search field takes focus as it opens, so typing finds a component straight away.
  useEffect(() => {
    if (adding) search.current?.querySelector("input")?.focus();
  }, [adding]);

  const finish = () => {
    setAdding(false);
    requestAnimationFrame(() => addButton.current?.focus());
  };

  return (
    <nav aria-labelledby={labelId} className={`flex flex-col gap-2 px-2 py-3 ${className ?? ""}`}>
      <h2 id={labelId} className="px-2 font-semibold text-muted-foreground text-xs">
        Files
      </h2>
      <TreeView
        aria-labelledby={labelId}
        items={items}
        expanded={expanded ?? folders}
        onExpandedChange={setExpanded}
        selected={[active]}
        onSelectedChange={(ids) => {
          const file = ids[0];
          if (file && file in files) onOpen(file);
        }}
        className="font-mono text-[0.8125rem]"
      />
      {adding ? (
        <div ref={search}>
          <Combobox
            aria-label="Add component"
            placeholder="Search components"
            size="sm"
            defaultOpen
            disabled={busy}
            items={addable.map((component) => ({ value: component.name, label: component.title }))}
            emptyMessage={'No components match "{query}"'}
            onOpenChange={(open) => {
              if (!open && !busy) finish();
            }}
            onValueChange={(value) => {
              if (typeof value !== "string" || !value) return;
              setBusy(true);
              void onAdd(value).finally(() => {
                setBusy(false);
                finish();
              });
            }}
            data-testid="add-component-input"
          />
        </div>
      ) : (
        <Button
          ref={addButton}
          variant="outline"
          size="sm"
          className="mt-1 w-full border-dashed"
          onClick={() => setAdding(true)}
        >
          + Add component
        </Button>
      )}
    </nav>
  );
}
