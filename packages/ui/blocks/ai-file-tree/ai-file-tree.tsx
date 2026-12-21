"use client";

import { type KeyboardEvent, useMemo, useRef, useState } from "react";
import { Icon } from "../../src/icon";
import { type ChangedFile, fileTreeSample } from "./sample-data";

export type { ChangedFile } from "./sample-data";

export interface AiFileTreeProps {
  files?: ChangedFile[];
  /** Called with a file's path when it is chosen with Enter or a click. */
  onOpenFile?: (path: string) => void;
  className?: string;
}

interface Node {
  id: string;
  name: string;
  file?: ChangedFile;
  children: Node[];
}

/** Folders from the paths, each run of single folders joined into one ("src/billing"). */
export function treeOf(files: readonly ChangedFile[]): Node[] {
  const root: Node = { id: "", name: "", children: [] };
  for (const file of files) {
    const parts = file.path.split("/").filter(Boolean);
    let at = root;
    parts.forEach((part, index) => {
      const id = parts.slice(0, index + 1).join("/");
      const last = index === parts.length - 1;
      let next = at.children.find((child) => child.name === part && !child.file === !last);
      if (!next) {
        next = { id, name: part, children: [], ...(last ? { file } : {}) };
        at.children.push(next);
      }
      at = next;
    });
  }
  const join = (node: Node): Node => {
    let current = node;
    while (!current.file && current.children.length === 1 && !current.children[0]?.file) {
      const only = current.children[0] as Node;
      current = { ...only, name: `${current.name}/${only.name}` };
    }
    const children = current.children.map(join).sort(
      // Folders first, then by name.
      (a, b) => Number(Boolean(a.file)) - Number(Boolean(b.file)) || a.name.localeCompare(b.name),
    );
    return { ...current, children };
  };
  return root.children
    .map(join)
    .sort(
      (a, b) => Number(Boolean(a.file)) - Number(Boolean(b.file)) || a.name.localeCompare(b.name),
    );
}

const letters = {
  added: { letter: "A", word: "Added", tone: "text-success-text" },
  changed: { letter: "M", word: "Changed", tone: "text-warning-text" },
  deleted: { letter: "D", word: "Deleted", tone: "text-danger-text" },
} as const;

interface Row {
  node: Node;
  level: number;
  parent: string | undefined;
  setsize: number;
  posinset: number;
}

/**
 * The files a change touched, as a tree: each file with its added and removed lines and A, M or D,
 * read as "Added", "Changed" or "Deleted"; deleted files are struck through. It is keyed as a tree:
 * Up and Down move, Right opens a folder or goes in, Left closes it or goes up, Home and End jump,
 * and Enter on a file opens it.
 */
export function AiFileTree({ files = fileTreeSample, onOpenFile, className }: AiFileTreeProps) {
  const tree = useMemo(() => treeOf(files), [files]);
  const [closed, setClosed] = useState<string[]>([]);
  const [focused, setFocused] = useState<string>();
  const rowRefs = useRef(new Map<string, HTMLDivElement>());

  const rows: Row[] = [];
  const walk = (nodes: Node[], level: number, parent: string | undefined) => {
    nodes.forEach((node, index) => {
      rows.push({ node, level, parent, setsize: nodes.length, posinset: index + 1 });
      if (!node.file && !closed.includes(node.id)) walk(node.children, level + 1, node.id);
    });
  };
  walk(tree, 1, undefined);

  const additions = files.reduce((sum, file) => sum + file.additions, 0);
  const deletions = files.reduce((sum, file) => sum + file.deletions, 0);
  const tabStop = rows.find((row) => row.node.id === focused) ?? rows[0];

  const focusRow = (id: string | undefined) => {
    if (id === undefined) return;
    setFocused(id);
    rowRefs.current.get(id)?.focus();
  };
  const setOpen = (id: string, open: boolean) =>
    setClosed((ids) => (open ? ids.filter((other) => other !== id) : [...ids, id]));

  const onKeyDown = (event: KeyboardEvent, row: Row, index: number) => {
    const folder = !row.node.file;
    const open = folder && !closed.includes(row.node.id);
    let handled = true;
    switch (event.key) {
      case "ArrowDown":
        focusRow(rows[index + 1]?.node.id);
        break;
      case "ArrowUp":
        focusRow(rows[index - 1]?.node.id);
        break;
      case "ArrowRight":
        if (folder && !open) setOpen(row.node.id, true);
        else if (open) focusRow(row.node.children[0]?.id);
        break;
      case "ArrowLeft":
        if (open) setOpen(row.node.id, false);
        else focusRow(row.parent);
        break;
      case "Home":
        focusRow(rows[0]?.node.id);
        break;
      case "End":
        focusRow(rows[rows.length - 1]?.node.id);
        break;
      case "Enter":
      case " ":
        if (row.node.file) onOpenFile?.(row.node.file.path);
        else setOpen(row.node.id, !open);
        break;
      default:
        handled = false;
    }
    if (handled) event.preventDefault();
  };

  return (
    <section
      data-slot="ai-file-tree"
      aria-label="Changed files"
      className={`flex min-w-0 flex-col overflow-hidden rounded-card border border-border bg-surface ${className ?? ""}`}
    >
      <header className="flex items-center justify-between gap-3 border-border border-b px-4 py-2.5">
        <h3 className="font-medium text-foreground text-sm">
          {files.length} {files.length === 1 ? "file" : "files"} changed
        </h3>
        <p className="font-mono text-xs tabular-nums">
          <span className="text-success-text">+{additions}</span>{" "}
          <span className="text-danger-text">−{deletions}</span>
          <span className="sr-only">
            : {additions} lines added, {deletions} removed
          </span>
        </p>
      </header>
      <div role="tree" aria-label="Changed files" className="flex flex-col p-1.5">
        {rows.map((row, index) => {
          const { node } = row;
          const folder = !node.file;
          const open = folder && !closed.includes(node.id);
          const mark = node.file ? letters[node.file.status] : undefined;
          return (
            <div
              key={node.id}
              ref={(element) => {
                if (element) rowRefs.current.set(node.id, element);
                else rowRefs.current.delete(node.id);
              }}
              role="treeitem"
              aria-level={row.level}
              aria-setsize={row.setsize}
              aria-posinset={row.posinset}
              aria-expanded={folder ? open : undefined}
              aria-selected={false}
              tabIndex={row === tabStop ? 0 : -1}
              data-status={node.file?.status}
              onFocus={() => setFocused(node.id)}
              onKeyDown={(event) => onKeyDown(event, row, index)}
              onClick={() => {
                focusRow(node.id);
                if (node.file) onOpenFile?.(node.file.path);
                else setOpen(node.id, !open);
              }}
              style={{ paddingInlineStart: `calc(${row.level - 1} * 1rem + 0.5rem)` }}
              className="flex min-h-8 cursor-pointer select-none items-center gap-2 rounded-control pe-2 text-sm outline-none transition-colors duration-(--duration-fast) ease-standard hover:bg-hover focus-visible:shadow-focus-ring pointer-coarse:min-h-touch-min"
            >
              <span
                aria-hidden="true"
                className={`flex size-4 shrink-0 items-center justify-center text-muted-foreground transition-transform duration-(--duration-fast) motion-reduce:transition-none [&_svg]:size-3.5 ${open ? "rotate-90 rtl:-rotate-90" : ""} rtl:[&_svg]:-scale-x-100`}
              >
                {folder ? <Icon name="chevron-right" /> : null}
              </span>
              <Icon
                name={folder ? "folder" : "file"}
                size="sm"
                className="shrink-0 text-muted-foreground"
              />
              <span
                className={`min-w-0 flex-1 truncate ${folder ? "text-muted-foreground" : node.file?.status === "deleted" ? "text-muted-foreground line-through" : "text-foreground"}`}
              >
                {node.name}
              </span>
              {node.file ? (
                <>
                  <span className="shrink-0 font-mono text-xs tabular-nums">
                    {node.file.additions > 0 ? (
                      <span className="text-success-text">+{node.file.additions}</span>
                    ) : null}
                    {node.file.additions > 0 && node.file.deletions > 0 ? " " : null}
                    {node.file.deletions > 0 ? (
                      <span className="text-danger-text">−{node.file.deletions}</span>
                    ) : null}
                    <span className="sr-only">
                      , {node.file.additions} added, {node.file.deletions} removed
                    </span>
                  </span>
                  {mark ? (
                    <span
                      className={`w-3 shrink-0 text-center font-medium font-mono text-xs ${mark.tone}`}
                    >
                      <span aria-hidden="true">{mark.letter}</span>
                      <span className="sr-only">, {mark.word}</span>
                    </span>
                  ) : null}
                </>
              ) : null}
            </div>
          );
        })}
      </div>
    </section>
  );
}
