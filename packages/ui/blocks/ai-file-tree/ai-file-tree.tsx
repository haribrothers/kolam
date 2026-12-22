"use client";

import { type KeyboardEvent, useMemo, useState } from "react";
import { type TreeItem, TreeView } from "../../src/tree-view";
import { type ChangedFile, fileTreeSample } from "./sample-data";

export type { ChangedFile } from "./sample-data";

export interface AiFileTreeProps {
  files?: ChangedFile[];
  /** The heading. Default "4 files changed". */
  title?: string;
  /** Lists each file by its full path, with "Added", "Changed" or "Deleted" in words, not folders. */
  paths?: boolean;
  /** Shows this many files, then "and 4 more", which shows the rest. */
  limit?: number;
  /** Called when "and 4 more" is chosen. */
  onShowAll?: () => void;
  /** Called with a file's path when it is chosen with Enter or a click. */
  onOpenFile?: (path: string) => void;
  className?: string;
}

const none: string[] = [];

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

/** A file's added and removed lines and what happened to it, read as words. */
function FileCounts({ file, words }: { file: ChangedFile; words: boolean }) {
  const { letter, word, tone } = letters[file.status];
  return (
    <>
      <span dir="ltr" className="font-mono text-xs tabular-nums">
        {file.additions > 0 ? <span className="text-success-text">+{file.additions}</span> : null}
        {file.additions > 0 && file.deletions > 0 ? " " : null}
        {file.deletions > 0 ? <span className="text-danger-text">−{file.deletions}</span> : null}
        <span className="sr-only">
          , {file.additions} added, {file.deletions} removed
        </span>
      </span>
      {words ? (
        <span className={`text-end sm:min-w-14 font-medium text-xs ${tone}`}>
          <span className="sr-only">, </span>
          {word}
        </span>
      ) : (
        <span className={`w-3 text-center font-medium font-mono text-xs ${tone}`}>
          <span aria-hidden="true">{letter}</span>
          <span className="sr-only">, {word}</span>
        </span>
      )}
    </>
  );
}

/** A name in the row's tone: folders are quiet, and a deleted file is struck through. */
const nameOf = (name: string, file?: ChangedFile) => (
  <bdi
    className={
      file
        ? file.status === "deleted"
          ? "text-muted-foreground line-through"
          : undefined
        : "text-muted-foreground"
    }
  >
    {name}
  </bdi>
);

/**
 * The files a change touched, as a tree: each file with its added and removed lines and A, M or D,
 * read as "Added", "Changed" or "Deleted"; deleted files are struck through. It is keyed as a tree:
 * Up and Down move, Right opens a folder or goes in, Left closes it or goes up, Home and End jump,
 * typing a name jumps to it, and Enter on a file opens it.
 */
export function AiFileTree({
  files = fileTreeSample,
  title,
  paths = false,
  limit,
  onShowAll,
  onOpenFile,
  className,
}: AiFileTreeProps) {
  const [closed, setClosed] = useState<string[]>([]);
  const [all, setAll] = useState(false);
  const shown = limit === undefined || all ? files : files.slice(0, limit);
  const hidden = files.length - shown.length;

  const { items, folders } = useMemo(() => {
    const folders: string[] = [];
    const itemOf = (node: Node): TreeItem => {
      if (!node.file) folders.push(node.id);
      return {
        id: node.id,
        label: node.name,
        content: nameOf(node.name, node.file),
        end: node.file ? <FileCounts file={node.file} words={paths} /> : undefined,
        children: node.file ? undefined : node.children.map(itemOf),
      };
    };
    const nodes = paths
      ? shown.map((file): Node => ({ id: file.path, name: file.path, file, children: [] }))
      : treeOf(shown);
    return { items: nodes.map(itemOf), folders };
  }, [shown, paths]);

  const additions = files.reduce((sum, file) => sum + file.additions, 0);
  const deletions = files.reduce((sum, file) => sum + file.deletions, 0);

  // Enter opens and closes a folder, as a click on it does; on a file the tree reports the choice.
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    const row = (event.target as HTMLElement).closest<HTMLElement>("[role=treeitem]");
    if (!row?.hasAttribute("aria-expanded")) return;
    event.preventDefault();
    row.click();
  };

  return (
    <section
      data-slot="ai-file-tree"
      aria-label="Changed files"
      className={`flex min-w-0 flex-col overflow-hidden rounded-card border border-border bg-surface ${className ?? ""}`}
    >
      <header className="flex items-center justify-between gap-3 border-border border-b px-4 py-2.5">
        <h2 className="font-medium text-foreground text-sm">
          <bdi>{title ?? `${files.length} ${files.length === 1 ? "file" : "files"} changed`}</bdi>
        </h2>
        <p className="font-mono text-xs tabular-nums">
          <span dir="ltr">
            <span className="text-success-text">+{additions}</span>{" "}
            <span className="text-danger-text">−{deletions}</span>
          </span>
          <span className="sr-only">
            : {additions} lines added, {deletions} removed
          </span>
        </p>
      </header>
      <TreeView
        aria-label="Changed files"
        items={items}
        expanded={folders.filter((id) => !closed.includes(id))}
        onExpandedChange={(open) => setClosed(folders.filter((id) => !open.includes(id)))}
        // Choosing a file opens it; nothing stays selected.
        selected={none}
        onSelectedChange={([id]) => {
          const file = files.find((other) => other.path === id);
          if (file) onOpenFile?.(file.path);
        }}
        onKeyDown={onKeyDown}
        // With no folders there is nothing to expand, so the arrows' place closes up.
        className={`p-1.5 ${paths ? "text-[0.8125rem] [&_[data-slot=tree-view-expander]]:hidden" : ""}`}
      />
      {hidden > 0 ? (
        <button
          type="button"
          onClick={() => {
            setAll(true);
            onShowAll?.();
          }}
          className="mx-1.5 mb-1.5 flex min-h-7 items-center rounded-control px-2 text-start text-muted-foreground text-sm outline-none transition-colors duration-(--duration-fast) ease-standard hover:bg-hover hover:text-foreground focus-visible:shadow-focus-ring motion-reduce:transition-none pointer-coarse:min-h-touch-min"
        >
          and {hidden} more
        </button>
      ) : null}
    </section>
  );
}
