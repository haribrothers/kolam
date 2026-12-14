"use client";

import { type KeyboardEvent, useRef, useState } from "react";
import { TerminalBar, TerminalLine } from "./terminal";

export interface StarterOption {
  value: string;
  label: string;
  hint?: string;
}

interface TreeNode {
  name: string;
  path: string;
  children: TreeNode[];
}

/** Paths as a tree: each level in the order the paths come, files with a note first. */
function tree(paths: string[]): TreeNode[] {
  const root: TreeNode = { name: "", path: "", children: [] };
  for (const file of paths) {
    let node = root;
    file.split("/").forEach((part, i, parts) => {
      const path = parts.slice(0, i + 1).join("/");
      let child = node.children.find((c) => c.name === part);
      if (!child) {
        child = { name: part, path, children: [] };
        node.children.push(child);
      }
      node = child;
    });
  }
  return root.children;
}

function FolderIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinejoin="round"
      aria-hidden="true"
      className="size-4 shrink-0 text-muted-foreground"
    >
      <path d="M3 6h6l2 2h10v11H3z" />
    </svg>
  );
}

function FileIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinejoin="round"
      aria-hidden="true"
      className="size-4 shrink-0 text-muted-foreground"
    >
      <path d="M14 3H6v18h12V7z" />
      <path d="M14 3v4h4" />
    </svg>
  );
}

function Tree({ nodes, notes }: { nodes: TreeNode[]; notes: Readonly<Record<string, string>> }) {
  return (
    <ul className="flex flex-col">
      {nodes.map((node) => {
        const folder = node.children.length > 0;
        const note = notes[node.path];
        return (
          <li key={node.path} data-file={folder ? undefined : node.path}>
            <div className="flex flex-wrap items-center justify-between gap-x-3 rounded-control px-2 py-1">
              <span className="flex min-w-0 items-center gap-2 font-mono text-[0.8125rem] text-foreground">
                {folder ? <FolderIcon /> : <FileIcon />}
                <span className="break-all">{folder ? `${node.name}/` : node.name}</span>
              </span>
              {note ? <span className="text-muted-foreground text-xs">{note}</span> : null}
            </div>
            {folder ? (
              <div className="ms-5">
                <Tree nodes={node.children} notes={notes} />
              </div>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

/**
 * "Run the starter": pick what you are building in the terminal (click, or arrows and Enter) and
 * the tree beside it shows the files that project gets.
 */
export function RegistryStarterDemo({
  namespace,
  folder,
  message,
  options,
  answers,
  files,
  notes,
}: {
  namespace: string;
  folder: string;
  message: string;
  options: StarterOption[];
  /** The answers after the kind, as `? Question Answer` lines. */
  answers: { message: string; answer: string }[];
  files: Record<string, string[]>;
  notes: Readonly<Record<string, string>>;
}) {
  const [kind, setKind] = useState(options[0]?.value ?? "");
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const created = files[kind] ?? [];

  const onKeyDown = (event: KeyboardEvent, index: number) => {
    const step = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
    if (step === 0) return;
    event.preventDefault();
    const next = (index + step + options.length) % options.length;
    setKind(options[next]?.value ?? kind);
    refs.current[next]?.focus();
  };

  return (
    <div className="not-prose my-4 grid gap-4 @3xl:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
      <div className="min-w-0 overflow-hidden rounded-lg bg-code-surface text-code-text">
        <TerminalBar title="~/code — zsh" />
        <div className="overflow-x-auto p-4 font-mono text-[0.8125rem] leading-[1.6]">
          <div className="w-max min-w-full">
            <TerminalLine line="$ npx kolamui@latest registry init" />
            <TerminalLine line={`? Namespace ${namespace}`} />
            <TerminalLine line={`? ${message}`} />
            <div role="radiogroup" aria-label={message} className="my-1 flex flex-col">
              {options.map((option, i) => {
                const on = option.value === kind;
                return (
                  // biome-ignore lint/a11y/useSemanticElements: the options are lines of the terminal, drawn as text.
                  <button
                    key={option.value}
                    ref={(el) => {
                      refs.current[i] = el;
                    }}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    tabIndex={on ? 0 : -1}
                    onClick={() => setKind(option.value)}
                    onKeyDown={(event) => onKeyDown(event, i)}
                    className={`flex cursor-pointer gap-3 whitespace-pre rounded-control px-2 pointer-coarse:py-2.5 text-start outline-none focus-visible:shadow-focus-ring ${on ? "bg-code-text/10" : "hover:bg-code-text/5"}`}
                  >
                    <span aria-hidden="true" className="text-code-keyword">
                      {on ? "›" : " "}
                    </span>
                    <span className={on ? "font-semibold" : ""}>{option.label}</span>
                    {option.hint ? (
                      <span className={on ? "text-code-text" : "text-code-comment"}>
                        {option.hint}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
            {answers.map((a) => (
              <TerminalLine key={a.message} line={`? ${a.message} ${a.answer}`} />
            ))}
            <TerminalLine line={`✔ Created ${folder} with ${created.length} files`} />
            <TerminalLine line="✔ Installed dependencies" />
            <TerminalLine line={`Next: cd ${folder} && npx kolamui dev`} tone="muted" />
          </div>
        </div>
      </div>
      <section
        aria-labelledby="starter-creates"
        aria-live="polite"
        className="min-w-0 rounded-card border border-border"
      >
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-border border-b px-4 py-3">
          <h3 id="starter-creates" className="font-semibold text-foreground text-sm">
            What it creates
          </h3>
          <span className="text-muted-foreground text-xs">Kolam stays a dependency</span>
        </div>
        <div className="p-2" data-starter-tree={kind}>
          <p className="flex items-center gap-2 px-2 py-1 font-mono text-[0.8125rem] text-foreground">
            <FolderIcon />
            {folder}/
          </p>
          <div className="ms-5">
            <Tree nodes={tree(created)} notes={notes} />
          </div>
        </div>
      </section>
    </div>
  );
}
