"use client";

import { Badge } from "@internal/ui/components/badge";
import { Dialog, DialogContent, DialogTitle } from "@internal/ui/components/dialog";
import { Kbd } from "@internal/ui/components/kbd";
import { focusRing } from "@internal/ui/system/control";
import { staticClient } from "fumadocs-core/search/client/orama-static";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  createContext,
  type KeyboardEvent,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  addRecent,
  groupResults,
  moveHighlight,
  parseRecent,
  type ResultSection,
  recentStorageKey,
  removeRecent,
  resultCountText,
  type SearchEntry,
  searchGroupLetters,
  searchParams,
} from "../../lib/search";
import { proseLink } from "./styles";

interface SearchControls {
  /** Opens the docs search dialog, optionally with a query already typed. */
  openSearch: (query?: string) => void;
}

const SearchContext = createContext<SearchControls | null>(null);

export function useSearchDialog(): SearchControls {
  const controls = useContext(SearchContext);
  if (!controls) throw new Error("useSearchDialog must be used inside SearchProvider.");
  return controls;
}

export interface SearchProviderProps {
  /** What the dialog suggests before anything is typed, when there are no recent pages. */
  suggestions: readonly SearchEntry[];
  /** The field's label and placeholder. */
  label: string;
  children: ReactNode;
}

/** The search index and the result details, fetched once per visit when search first opens. */
const client = staticClient({ from: "/api/search", search: searchParams });
let entriesRequest: Promise<Map<string, SearchEntry>> | undefined;
function loadEntries(): Promise<Map<string, SearchEntry>> {
  entriesRequest ??= fetch("/api/search/entries")
    .then((response) => response.json() as Promise<{ entries: SearchEntry[] }>)
    .then(({ entries }) => new Map(entries.map((entry) => [entry.url, entry])))
    .catch((error: unknown) => {
      entriesRequest = undefined;
      throw error;
    });
  return entriesRequest;
}

/** The playground editor keeps ⌘K for itself. */
function inPlaygroundEditor(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest("[data-playground-editor]") !== null;
}

/**
 * Holds the one docs search dialog of the page. ⌘K or Ctrl K opens it from anywhere, even while
 * typing in another field; closing it returns focus to whatever opened it.
 */
export function SearchProvider({ suggestions, label, children }: SearchProviderProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const opener = useRef<HTMLElement | null>(null);

  const openSearch = useCallback((initial = "") => {
    const active = document.activeElement;
    opener.current = active instanceof HTMLElement && active !== document.body ? active : null;
    setQuery(initial);
    setOpen(true);
  }, []);

  const onOpenChange = useCallback((next: boolean) => {
    setOpen(next);
    if (next) return;
    // Back to the element that opened the dialog, once the dialog has let go of focus.
    const element = opener.current;
    requestAnimationFrame(() => {
      if (element?.isConnected) element.focus();
    });
  }, []);

  useEffect(() => {
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.altKey || event.key.toLowerCase() !== "k") {
        return;
      }
      if (inPlaygroundEditor(event.target)) return;
      event.preventDefault();
      openSearch();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [openSearch]);

  const controls = useMemo(() => ({ openSearch }), [openSearch]);
  return (
    <SearchContext value={controls}>
      {children}
      <Dialog open={open} onOpenChange={onOpenChange} adaptive="dialog">
        {open ? (
          <DialogContent
            closeButton={false}
            className="sm:top-[12vh]! sm:max-w-140! sm:translate-y-0! max-sm:inset-0! max-sm:size-full! max-sm:max-h-none! max-sm:max-w-none! max-sm:translate-0! max-sm:rounded-none! max-sm:border-0! gap-0! overflow-hidden p-0!"
          >
            <DialogTitle className="sr-only">Search docs</DialogTitle>
            <SearchPanel
              initialQuery={query}
              label={label}
              suggestions={suggestions}
              onClose={() => onOpenChange(false)}
            />
          </DialogContent>
        ) : null}
      </Dialog>
    </SearchContext>
  );
}

interface Listed {
  entry: SearchEntry;
  section: ResultSection | { group: "recent" | "suggestions"; heading: string };
}

function readRecent(): SearchEntry[] {
  try {
    return parseRecent(window.localStorage.getItem(recentStorageKey));
  } catch {
    return [];
  }
}

function writeRecent(recent: SearchEntry[]) {
  try {
    window.localStorage.setItem(recentStorageKey, JSON.stringify(recent));
  } catch {
    // Storage may be off; search still works, it just doesn't remember.
  }
}

function SearchPanel({
  initialQuery,
  label,
  suggestions,
  onClose,
}: {
  initialQuery: string;
  label: string;
  suggestions: readonly SearchEntry[];
  onClose: () => void;
}) {
  const id = useId();
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const [entries, setEntries] = useState<Map<string, SearchEntry> | null>(null);
  const [results, setResults] = useState<{ query: string; sections: ResultSection[] } | null>(null);
  const [recent, setRecent] = useState<SearchEntry[]>([]);
  const [highlighted, setHighlighted] = useState(0);
  const latest = useRef(initialQuery);

  useEffect(() => {
    setRecent(readRecent());
    void loadEntries().then(setEntries, () => setEntries(new Map()));
  }, []);

  // Each keystroke searches the index in the browser; only the newest query's results show.
  useEffect(() => {
    latest.current = query;
    const term = query.trim();
    if (!term || !entries) return;
    void Promise.resolve(client.search(term)).then((found) => {
      if (latest.current !== query) return;
      setResults({
        query,
        sections: groupResults(
          found.map((result) => result.url),
          entries,
        ),
      });
      setHighlighted(0);
    });
  }, [query, entries]);

  const typed = query.trim() !== "";
  // The last results stay until the newest query's arrive, so the list doesn't flicker.
  const current = typed ? results : null;
  const settled = current !== null && current.query === query;
  const listed: Listed[] = useMemo(() => {
    if (typed) {
      return (current?.sections ?? []).flatMap((section) =>
        section.entries.map((entry) => ({ entry, section })),
      );
    }
    const section =
      recent.length > 0
        ? { group: "recent" as const, heading: "Recent" }
        : { group: "suggestions" as const, heading: "Suggestions" };
    return (recent.length > 0 ? recent : suggestions).map((entry) => ({ entry, section }));
  }, [typed, current, recent, suggestions]);

  useEffect(() => {
    if (!typed) setHighlighted(0);
  }, [typed]);

  const active = listed[highlighted];
  const optionId = (index: number) => `${id}-option-${index}`;

  const activeId = active ? optionId(highlighted) : undefined;
  useEffect(() => {
    if (activeId) document.getElementById(activeId)?.scrollIntoView?.({ block: "nearest" });
  }, [activeId]);

  const openEntry = (entry: SearchEntry, newTab: boolean) => {
    const next = addRecent(readRecent(), entry);
    writeRecent(next);
    setRecent(next);
    if (newTab) {
      window.open(entry.url, "_blank", "noopener");
      return;
    }
    router.push(entry.url);
    onClose();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setHighlighted((index) =>
        moveHighlight(index, listed.length, event.key === "ArrowDown" ? 1 : -1),
      );
    } else if (event.key === "Enter" && active) {
      event.preventDefault();
      openEntry(active.entry, event.metaKey || event.ctrlKey);
    } else if (event.key === "Delete" && !typed && active?.section.group === "recent") {
      event.preventDefault();
      const next = removeRecent(recent, active.entry.url);
      writeRecent(next);
      setRecent(next);
      setHighlighted((index) => Math.min(index, Math.max(next.length - 1, 0)));
    }
  };

  // Sections in order, each with its entries' positions in the flat list.
  const sections: { key: string; heading: string; items: { listed: Listed; index: number }[] }[] =
    [];
  listed.forEach((item, index) => {
    const last = sections.at(-1);
    if (last && last.key === item.section.group) last.items.push({ listed: item, index });
    else
      sections.push({
        key: item.section.group,
        heading: item.section.heading,
        items: [{ listed: item, index }],
      });
  });

  const noResults = typed && settled && listed.length === 0;
  return (
    <div className="flex min-h-0 flex-1 flex-col bg-popover text-sm max-sm:h-full">
      <div className="flex h-14 shrink-0 items-center gap-3 border-border border-b px-4 text-muted-foreground">
        <SearchGlyph />
        <input
          role="combobox"
          aria-label={label}
          aria-expanded="true"
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-activedescendant={activeId}
          autoComplete="off"
          spellCheck={false}
          // biome-ignore lint/a11y/noAutofocus: the dialog exists to type a query; focus starts here.
          autoFocus
          placeholder={label}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={onKeyDown}
          className="h-full min-w-0 flex-1 bg-transparent text-base text-foreground outline-none placeholder:text-placeholder"
        />
        <button
          type="button"
          onClick={onClose}
          className={`inline-flex h-6 shrink-0 items-center rounded-xs border border-input px-1.5 font-mono text-muted-foreground text-xs pointer-coarse:min-h-touch-min hover:bg-hover ${focusRing}`}
        >
          esc<span className="sr-only"> (close search)</span>
        </button>
      </div>
      <div role="status" className="sr-only">
        {typed && settled ? resultCountText(listed.length) : ""}
      </div>
      <div
        id={`${id}-list`}
        role="listbox"
        aria-label="Results"
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2 empty:hidden sm:max-h-[min(60vh,32rem)]"
      >
        {sections.map((section) => (
          // biome-ignore lint/a11y/useSemanticElements: a group of options inside a listbox, not a form fieldset.
          <div
            key={section.key}
            role="group"
            aria-labelledby={`${id}-${section.key}`}
            className="flex flex-col pb-1"
          >
            <div
              id={`${id}-${section.key}`}
              role="presentation"
              className="flex h-8 items-end px-2 pb-1.5 font-medium text-muted-foreground text-xs"
            >
              {section.heading}
            </div>
            {section.items.map(({ listed: item, index }) => (
              <ResultRow
                key={`${section.key}-${item.entry.url}`}
                id={optionId(index)}
                entry={item.entry}
                selected={index === highlighted}
                onHover={() => setHighlighted(index)}
                onOpen={(newTab) => openEntry(item.entry, newTab)}
              />
            ))}
          </div>
        ))}
      </div>
      {noResults ? (
        <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
          <p className="font-medium text-foreground">No results for "{query.trim()}"</p>
          <p className="text-muted-foreground text-xs">
            Try another word, or browse{" "}
            <Link href="/docs/components" onClick={onClose} className={proseLink}>
              All components
            </Link>
            .
          </p>
        </div>
      ) : null}
      <div className="flex shrink-0 items-center gap-4 border-border border-t px-4 py-2 text-muted-foreground text-xs max-sm:hidden">
        <span className="flex items-center gap-1">
          <Kbd keys={["up"]} />
          <Kbd keys={["down"]} /> to move
        </span>
        <span className="flex items-center gap-1">
          <Kbd keys={["enter"]} /> to open
        </span>
        <span className="flex items-center gap-1">
          <kbd className="font-mono">esc</kbd> to close
        </span>
      </div>
    </div>
  );
}

function ResultRow({
  id,
  entry,
  selected,
  onHover,
  onOpen,
}: {
  id: string;
  entry: SearchEntry;
  selected: boolean;
  onHover: () => void;
  onOpen: (newTab: boolean) => void;
}) {
  return (
    // biome-ignore lint/a11y/useFocusableInteractive lint/a11y/useKeyWithClickEvents: focus stays in the search field, which moves through the options with aria-activedescendant and opens them with Enter.
    <div
      id={id}
      role="option"
      aria-selected={selected}
      data-slot="search-result"
      // Keeps focus in the search field while the pointer picks a result.
      onMouseDown={(event) => event.preventDefault()}
      // Only a pointer that actually moves takes the highlight, so scrolling under a still pointer
      // doesn't steal it from the keyboard.
      onPointerMove={() => {
        if (!selected) onHover();
      }}
      onClick={(event) => onOpen(event.metaKey || event.ctrlKey)}
      className="flex min-h-14 cursor-pointer select-none items-center gap-3 rounded-control px-2.5 py-2 aria-selected:bg-hover"
    >
      <span
        aria-hidden="true"
        className="flex size-6 shrink-0 items-center justify-center rounded-xs border border-border font-mono text-muted-foreground text-xs"
      >
        {searchGroupLetters[entry.group]}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-foreground">{entry.title}</span>
        <span className="truncate text-muted-foreground text-xs">{entry.path}</span>
      </span>
      {entry.pro ? (
        <Badge variant="outline" className="font-mono">
          Pro
        </Badge>
      ) : null}
      {selected ? (
        <span aria-hidden="true" className="shrink-0 text-muted-foreground text-xs">
          ↵
        </span>
      ) : null}
    </div>
  );
}

function SearchGlyph() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
      className="size-icon-md shrink-0"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.5-3.5" />
    </svg>
  );
}
