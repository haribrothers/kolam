"use client";

import {
  type KeyboardEvent,
  type MouseEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Checkbox } from "../checkbox";
import { type TreeItem, type TreeViewProps, treeViewStyles } from "./styles";

/** Typed letters within this many milliseconds of each other build one search. */
const TYPEAHEAD_RESET = 500;

type Checked = boolean | "indeterminate";

interface Row {
  kind: "item";
  item: TreeItem;
  level: number;
  parentId: string | null;
  posinset: number;
  setsize: number;
}
interface LoadingRow {
  kind: "loading";
  parentId: string;
  level: number;
}

function ChevronIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M9 6l6 6-6 6" />
    </svg>
  );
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
    >
      <path d="M3 6.5A1.5 1.5 0 0 1 4.5 5h4l2 2h9A1.5 1.5 0 0 1 21 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z" />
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
    >
      <path d="M6 3h8l4 4v14H6z" />
      <path d="M14 3v4h4" />
    </svg>
  );
}

function SpinnerIcon({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/** State that follows a prop when it is given, and keeps its own value otherwise. */
function useControllable(
  value: string[] | undefined,
  initial: string[] | undefined,
  onChange: ((ids: string[]) => void) | undefined,
): [string[], (next: string[]) => void] {
  const [own, setOwn] = useState<string[]>(initial ?? []);
  const current = value ?? own;
  const set = useCallback(
    (next: string[]) => {
      if (value === undefined) setOwn(next);
      onChange?.(next);
    },
    [value, onChange],
  );
  return [current, set];
}

/**
 * Nested items that open and close, like files and folders. Up and Down move, Right opens or goes
 * in, Left closes or goes up, Home and End jump, Enter selects, * opens every sibling folder, and
 * typing a name jumps to it.
 */
export function TreeView({
  items,
  expanded: expandedProp,
  defaultExpanded,
  onExpandedChange,
  selected: selectedProp,
  defaultSelected,
  onSelectedChange,
  checkboxes = false,
  loadChildren,
  className,
  onKeyDown,
  ...props
}: TreeViewProps) {
  const styles = treeViewStyles();
  const [expandedList, setExpanded] = useControllable(
    expandedProp,
    defaultExpanded,
    onExpandedChange,
  );
  const [selectedList, setSelected] = useControllable(
    selectedProp,
    defaultSelected,
    onSelectedChange,
  );
  const expanded = useMemo(() => new Set(expandedList), [expandedList]);
  const selected = useMemo(() => new Set(selectedList), [selectedList]);
  const [loaded, setLoaded] = useState<ReadonlyMap<string, TreeItem[]>>(new Map());
  const [loading, setLoading] = useState<ReadonlySet<string>>(new Set());
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const rowRefs = useRef(new Map<string, HTMLDivElement>());
  const typeahead = useRef({ text: "", at: 0 });
  const requested = useRef(new Set<string>());

  const childrenOf = useCallback(
    (item: TreeItem): TreeItem[] | undefined => loaded.get(item.id) ?? item.children,
    [loaded],
  );
  const isLazy = useCallback(
    (item: TreeItem) =>
      Boolean(loadChildren) && item.children?.length === 0 && !loaded.has(item.id),
    [loadChildren, loaded],
  );

  // A lazy folder that is open (from the start, or opened from outside) loads its children.
  const load = useCallback(
    (item: TreeItem) => {
      if (!loadChildren || !isLazy(item) || requested.current.has(item.id)) return;
      requested.current.add(item.id);
      setLoading((current) => new Set(current).add(item.id));
      const done = () => {
        requested.current.delete(item.id);
        setLoading((current) => {
          const next = new Set(current);
          next.delete(item.id);
          return next;
        });
      };
      loadChildren(item.id).then(
        (children) => {
          setLoaded((current) => new Map(current).set(item.id, children));
          done();
        },
        // A failed load leaves the folder lazy, so opening it again tries again.
        done,
      );
    },
    [loadChildren, isLazy],
  );

  const rows = useMemo(() => {
    const out: (Row | LoadingRow)[] = [];
    const walk = (list: TreeItem[], level: number, parentId: string | null) => {
      list.forEach((item, index) => {
        out.push({
          kind: "item",
          item,
          level,
          parentId,
          posinset: index + 1,
          setsize: list.length,
        });
        if (!expanded.has(item.id)) return;
        if (loading.has(item.id)) {
          out.push({ kind: "loading", parentId: item.id, level: level + 1 });
          return;
        }
        const children = childrenOf(item);
        if (children) walk(children, level + 1, item.id);
      });
    };
    walk(items, 1, null);
    return out;
  }, [items, expanded, loading, childrenOf]);
  const itemRows = rows.filter((row): row is Row => row.kind === "item");

  useEffect(() => {
    for (const row of itemRows) if (expanded.has(row.item.id) && isLazy(row.item)) load(row.item);
  }, [itemRows, expanded, isLazy, load]);

  // The one row in the Tab order: the focused one, else the first selected, else the first.
  const tabStop =
    itemRows.find((row) => row.item.id === focusedId) ??
    itemRows.find((row) => selected.has(row.item.id)) ??
    itemRows[0];

  const focusRow = (id: string) => {
    setFocusedId(id);
    rowRefs.current.get(id)?.focus();
  };

  const setOpen = (item: TreeItem, open: boolean) => {
    if (open === expanded.has(item.id)) return;
    setExpanded(open ? [...expandedList, item.id] : expandedList.filter((id) => id !== item.id));
    if (open) load(item);
  };

  // Checkbox state: a folder is ticked when every child is, partly ticked when some are.
  const checkedOf = (item: TreeItem): Checked => {
    const children = childrenOf(item);
    if (!children || children.length === 0) return selected.has(item.id);
    const states = children.map(checkedOf);
    if (states.every((state) => state === true)) return true;
    if (states.every((state) => state === false)) return false;
    return "indeterminate";
  };

  const toggleChecked = (item: TreeItem) => {
    const next = new Set(selected);
    const on = checkedOf(item) !== true;
    const mark = (node: TreeItem) => {
      if (on) next.add(node.id);
      else next.delete(node.id);
      for (const child of childrenOf(node) ?? []) mark(child);
    };
    mark(item);
    // Folders are in the list exactly when everything in them is ticked.
    const settle = (node: TreeItem): boolean => {
      const children = childrenOf(node);
      if (!children || children.length === 0) return next.has(node.id);
      const all = children.map(settle).every(Boolean);
      if (all) next.add(node.id);
      else next.delete(node.id);
      return all;
    };
    for (const node of items) settle(node);
    setSelected([...next]);
  };

  const choose = (item: TreeItem) => {
    if (checkboxes) toggleChecked(item);
    else setSelected([item.id]);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || !tabStop) return;
    const index = itemRows.indexOf(tabStop);
    const row = tabStop;
    const item = row.item;
    const children = childrenOf(item);
    const folder = children !== undefined;
    const open = expanded.has(item.id);
    // Any other key ends a typed search.
    if (event.key.length !== 1) typeahead.current.text = "";
    let handled = true;
    switch (event.key) {
      case "ArrowDown": {
        const next = itemRows[index + 1];
        if (next) focusRow(next.item.id);
        break;
      }
      case "ArrowUp": {
        const previous = itemRows[index - 1];
        if (previous) focusRow(previous.item.id);
        break;
      }
      case "ArrowRight":
        if (folder && !open) setOpen(item, true);
        else if (folder && open && children?.[0] && !loading.has(item.id)) {
          focusRow(children[0].id);
        }
        break;
      case "ArrowLeft":
        if (folder && open) setOpen(item, false);
        else if (row.parentId) focusRow(row.parentId);
        break;
      case "Home": {
        const first = itemRows[0];
        if (first) focusRow(first.item.id);
        break;
      }
      case "End": {
        const last = itemRows[itemRows.length - 1];
        if (last) focusRow(last.item.id);
        break;
      }
      case "Enter":
      case " ":
        choose(item);
        break;
      case "*": {
        const closed = itemRows.filter(
          (other) =>
            other.parentId === row.parentId &&
            childrenOf(other.item) !== undefined &&
            !expanded.has(other.item.id),
        );
        if (closed.length > 0) {
          setExpanded([...expandedList, ...closed.map((other) => other.item.id)]);
          for (const other of closed) load(other.item);
        }
        break;
      }
      default:
        handled = false;
        if (event.key.length === 1 && /\S/.test(event.key) && !event.ctrlKey && !event.metaKey) {
          handled = true;
          const now = event.timeStamp;
          const state = typeahead.current;
          state.text = now - state.at > TYPEAHEAD_RESET ? event.key : state.text + event.key;
          state.at = now;
          const search = state.text.toLowerCase();
          const startsWith = (text: string) => (candidate: Row) =>
            candidate.item.label.toLowerCase().startsWith(text);
          // One letter typed again cycles through the names that start with it; a longer search
          // may still match the row it is on.
          const repeated = [...search].every((char) => char === search[0]);
          const match = repeated
            ? [...itemRows.slice(index + 1), ...itemRows.slice(0, index + 1)].find(
                startsWith(search[0] ?? ""),
              )
            : [...itemRows.slice(index), ...itemRows.slice(0, index)].find(startsWith(search));
          if (match) focusRow(match.item.id);
        }
    }
    if (handled) {
      event.preventDefault();
      event.stopPropagation();
    }
  };

  return (
    <div
      role="tree"
      aria-multiselectable={checkboxes || undefined}
      data-slot="tree-view"
      {...props}
      onKeyDown={handleKeyDown}
      className={styles.root({ className })}
    >
      {rows.map((row) => {
        // Rows are 28 px; each level indents 16 px past the 8 px gutter.
        const indent = { paddingInlineStart: `calc(var(--spacing) * (2 + 4 * ${row.level - 1}))` };
        if (row.kind === "loading") {
          return (
            <div
              key={`${row.parentId}-loading`}
              role="treeitem"
              aria-level={row.level}
              aria-disabled="true"
              tabIndex={-1}
              data-slot="tree-view-loading"
              className={styles.row({ className: styles.loading() })}
              style={indent}
            >
              <span className={styles.expander()} />
              Loading…
            </div>
          );
        }
        const { item } = row;
        const children = childrenOf(item);
        const folder = children !== undefined;
        const open = folder && expanded.has(item.id);
        const busy = loading.has(item.id);
        const checked = checkboxes ? checkedOf(item) : undefined;
        const isSelected = !checkboxes && selected.has(item.id);
        return (
          // biome-ignore lint/a11y/useKeyWithClickEvents: the tree handles every key for its rows
          <div
            key={item.id}
            ref={(element) => {
              if (element) rowRefs.current.set(item.id, element);
              else rowRefs.current.delete(item.id);
            }}
            role="treeitem"
            aria-level={row.level}
            aria-setsize={row.setsize}
            aria-posinset={row.posinset}
            aria-expanded={folder ? open : undefined}
            aria-busy={busy || undefined}
            aria-selected={checkboxes ? undefined : isSelected}
            aria-checked={
              checked === undefined ? undefined : checked === "indeterminate" ? "mixed" : checked
            }
            tabIndex={row === tabStop ? 0 : -1}
            data-slot="tree-view-item"
            className={styles.row()}
            style={indent}
            onFocus={() => setFocusedId(item.id)}
            onClick={(event: MouseEvent) => {
              focusRow(item.id);
              // The chevron only opens and closes; the rest of the row also selects.
              const onExpander = (event.target as Element).closest(
                "[data-slot=tree-view-expander]",
              );
              if (folder && (onExpander || !checkboxes)) setOpen(item, !open);
              if (!onExpander) choose(item);
            }}
          >
            <span
              data-slot="tree-view-expander"
              className={styles.expander({ className: open ? styles.open() : undefined })}
            >
              {busy ? (
                <SpinnerIcon className={styles.spinner()} />
              ) : folder ? (
                <ChevronIcon />
              ) : null}
            </span>
            {checkboxes ? (
              // The row carries aria-checked; the box is only its picture, so it stays out of
              // the Tab order and the accessibility tree.
              <span aria-hidden="true" className={styles.checkbox()}>
                <Checkbox
                  tabIndex={-1}
                  checked={checked}
                  onCheckedChange={() => toggleChecked(item)}
                  onClick={(event) => event.stopPropagation()}
                />
              </span>
            ) : null}
            <span className={styles.icon()}>{folder ? <FolderIcon /> : <FileIcon />}</span>
            <span className={styles.label()}>{item.label}</span>
          </div>
        );
      })}
    </div>
  );
}
