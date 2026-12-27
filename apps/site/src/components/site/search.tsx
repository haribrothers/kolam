"use client";

import { Badge } from "@internal/ui/components/badge";
import { Button } from "@internal/ui/components/button";
import { Dialog, DialogContent, DialogTitle } from "@internal/ui/components/dialog";
import { Icon, type KolamIconName } from "@internal/ui/components/icon";
import { Kbd } from "@internal/ui/components/kbd";
import { focusRing } from "@internal/ui/system/control";
import { type BuiltInIconPackId, iconPackInfo } from "@kolamui/icons/data";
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
import { loadPackSet, type PackSet, searchPackIcons } from "../../lib/icon-pack-sets";
import { browserPacks } from "../../lib/icon-pages";
import {
  addRecent,
  type ChipScope,
  chipCounts,
  chipScopes,
  groupResults,
  iconPackStorageKey,
  moveHighlight,
  moveInGrid,
  parseRecent,
  parseScope,
  type ResultSection,
  recentStorageKey,
  removeRecent,
  resultCountText,
  type ScopeId,
  type SearchEntry,
  scopeChip,
  scopeLabels,
  scopeListing,
  searchFieldLabel,
  searchParams,
  searchPlaceholder,
} from "../../lib/search";
import { BlockStatusBadge } from "../blocks/block-status";
import { FilterChips } from "../site-pages/filter-chips";
import { IconGrid, type IconTile, packTileLimit } from "./search-icon-grid";
import { ResultPicture } from "./search-pictures";
import { proseLink } from "./styles";

interface SearchControls {
  /** Opens the search dialog, optionally with a query already typed. */
  openSearch: (query?: string) => void;
}

const SearchContext = createContext<SearchControls | null>(null);

export function useSearchDialog(): SearchControls {
  const controls = useContext(SearchContext);
  if (!controls) throw new Error("useSearchDialog must be used inside SearchProvider.");
  return controls;
}

export interface SearchProviderProps {
  /** What the dialog suggests before anything is typed, after the recent results. */
  suggestions: readonly SearchEntry[];
  /** The scopes this build can narrow search to. */
  scopes?: readonly ScopeId[];
  children: ReactNode;
}

/** The search index and the result details, fetched once per visit when search first opens. */
const client = staticClient({ from: "/api/search", search: searchParams });
let entriesRequest: Promise<SearchEntry[]> | undefined;
function loadEntries(): Promise<SearchEntry[]> {
  entriesRequest ??= fetch("/api/search/entries")
    .then((response) => response.json() as Promise<{ entries: SearchEntry[] }>)
    .then(({ entries }) => entries)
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
 * Holds the one search dialog of the page. ⌘K or Ctrl K opens it from anywhere, even while typing
 * in another field; closing it returns focus to whatever opened it.
 */
export function SearchProvider({ suggestions, scopes = [], children }: SearchProviderProps) {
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
            className="sm:top-[12vh]! sm:max-w-160! sm:translate-y-0! max-sm:inset-0! max-sm:size-full! max-sm:max-h-none! max-sm:max-w-none! max-sm:translate-0! max-sm:rounded-none! max-sm:border-0! gap-0! overflow-hidden p-0!"
          >
            <DialogTitle className="sr-only">{searchFieldLabel}</DialogTitle>
            <SearchPanel
              initialQuery={query}
              suggestions={suggestions}
              scopes={scopes}
              onClose={() => onOpenChange(false)}
            />
          </DialogContent>
        ) : null}
      </Dialog>
    </SearchContext>
  );
}

/** One row or tile the highlight can rest on. */
type Listed =
  | { type: "entry"; entry: SearchEntry; section: string; heading: string; count?: number }
  | { type: "more"; query: string; section: string; heading: string }
  | { type: "tile"; tile: IconTile };

function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function readRecent(): SearchEntry[] {
  return parseRecent(readStorage(recentStorageKey));
}

function writeRecent(recent: SearchEntry[]) {
  try {
    window.localStorage.setItem(recentStorageKey, JSON.stringify(recent));
  } catch {
    // Storage may be off; search still works, it just doesn't remember.
  }
}

/** The pack last chosen on /icons, Lucide when there is none. */
function rememberedPack(): BuiltInIconPackId {
  const stored = readStorage(iconPackStorageKey);
  return browserPacks.find((pack) => pack === stored) ?? "lucide";
}

/** The token's icon for each scope. */
const scopeIcons: Record<ScopeId, KolamIconName> = {
  all: "search",
  pages: "folder",
  components: "grid",
  blocks: "grid",
  examples: "chart-bar",
  motion: "play",
  icons: "star",
  styling: "palette",
  themes: "palette",
  looks: "sliders",
  fonts: "pencil",
  docs: "file",
};

/** Tiles to a row in the icon grid: eight, or five on a phone. */
function useGridColumns(): number {
  const [columns, setColumns] = useState(8);
  useEffect(() => {
    const narrow = window.matchMedia("(max-width: 639px)");
    const update = () => setColumns(narrow.matches ? 5 : 8);
    update();
    narrow.addEventListener("change", update);
    return () => narrow.removeEventListener("change", update);
  }, []);
  return columns;
}

/** A pack's load: still coming, loaded, or failed. */
type PackLoad = { state: "loading" } | { state: "loaded"; set: PackSet } | { state: "failed" };

function SearchPanel({
  initialQuery,
  suggestions,
  scopes,
  onClose,
}: {
  initialQuery: string;
  suggestions: readonly SearchEntry[];
  scopes: readonly ScopeId[];
  onClose: () => void;
}) {
  const id = useId();
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const initial = parseScope(initialQuery, scopes);
  const [scope, setScope] = useState<ScopeId>(initial?.scope ?? "all");
  const [query, setQuery] = useState(initial?.rest ?? initialQuery);
  const [entries, setEntries] = useState<SearchEntry[] | null>(null);
  const [found, setFound] = useState<{ term: string; urls: string[] } | null>(null);
  const [recent, setRecent] = useState<SearchEntry[]>([]);
  const [highlighted, setHighlighted] = useState(0);
  const [pack, setPack] = useState<BuiltInIconPackId>("lucide");
  const [packs, setPacks] = useState<Partial<Record<BuiltInIconPackId, PackLoad>>>({});
  const columns = useGridColumns();
  const latest = useRef(query);

  useEffect(() => {
    setRecent(readRecent());
    setPack(rememberedPack());
    void loadEntries().then(setEntries, () => setEntries([]));
  }, []);

  const entryMap = useMemo(
    () => new Map((entries ?? []).map((entry) => [entry.url, entry])),
    [entries],
  );
  const term = query.trim();
  const gridMode = scope === "icons";
  const iconsOn = scopes.includes("icons");
  const packLabel = iconPackInfo(pack).label;

  // Each keystroke searches the index in the browser; only the newest query's results show.
  useEffect(() => {
    latest.current = term;
    if (!term || !entries) return;
    void Promise.resolve(client.search(term)).then((results) => {
      if (latest.current !== term) return;
      setFound({ term, urls: results.map((result) => result.url) });
    });
  }, [term, entries]);

  // The pack's whole set loads once the Icons scope shows it, through the loader /icons uses.
  const packLoad = packs[pack];
  const loadPack = useCallback((which: BuiltInIconPackId) => {
    setPacks((current) => ({ ...current, [which]: { state: "loading" } }));
    loadPackSet(which).then(
      (set) => setPacks((current) => ({ ...current, [which]: { state: "loaded", set } })),
      () => setPacks((current) => ({ ...current, [which]: { state: "failed" } })),
    );
  }, []);
  useEffect(() => {
    if (gridMode && !packLoad) loadPack(pack);
  }, [gridMode, packLoad, pack, loadPack]);

  // The last results stay until the newest query's arrive, so the list doesn't flicker.
  const current = term ? found : null;
  const settled = current !== null && current.term === term;
  const allSections = useMemo(
    () => (current ? groupResults(current.urls, entryMap, { query: current.term }) : []),
    [current, entryMap],
  );
  const sections: ResultSection[] = useMemo(() => {
    if (current) return groupResults(current.urls, entryMap, { scope, query: current.term });
    if (scope !== "all" && entries) return scopeListing(entries, scope);
    return [];
  }, [current, entryMap, scope, entries]);
  const counts = term ? chipCounts(allSections) : undefined;

  const packSet = packLoad?.state === "loaded" ? packLoad.set : undefined;
  const packMatches = useMemo(
    () => (gridMode && packSet ? searchPackIcons(term, packSet.icons) : []),
    [gridMode, packSet, term],
  );
  const listed: Listed[] = useMemo(() => {
    if (gridMode) {
      const kolam: IconTile[] = (
        sections.find((section) => section.group === "icons")?.entries ?? []
      ).map((entry) => ({ kind: "kolam", name: entry.visual ?? entry.title, entry }));
      const packTiles: IconTile[] = packMatches
        .slice(0, packTileLimit)
        .map((icon) => ({ kind: "pack", icon }));
      return [...kolam, ...packTiles].map((tile) => ({ type: "tile", tile }));
    }
    if (term || scope !== "all") {
      return sections.flatMap((section): Listed[] => {
        const rows: Listed[] = section.entries.map((entry) => ({
          type: "entry",
          entry,
          section: section.group,
          heading: section.heading,
          count: scope === "all" ? undefined : section.count,
        }));
        if (section.group === "icons" && scope === "all" && iconsOn && term) {
          rows.push({
            type: "more",
            query: term,
            section: section.group,
            heading: section.heading,
          });
        }
        return rows;
      });
    }
    return [
      ...recent.map(
        (entry): Listed => ({ type: "entry", entry, section: "recent", heading: "Recent" }),
      ),
      ...suggestions.map(
        (entry): Listed => ({
          type: "entry",
          entry,
          section: "suggestions",
          heading: "Suggestions",
        }),
      ),
    ];
  }, [gridMode, sections, packMatches, term, scope, iconsOn, recent, suggestions]);

  // The first result is highlighted whenever the list changes.
  const listKey = `${scope}|${current?.term ?? ""}|${gridMode ? "grid" : "list"}`;
  const [shownKey, setShownKey] = useState(listKey);
  if (shownKey !== listKey) {
    setShownKey(listKey);
    setHighlighted(0);
  }

  const active = listed[highlighted];
  const optionId = (index: number) => `${id}-option-${index}`;
  const activeId = active ? optionId(highlighted) : undefined;
  useEffect(() => {
    if (activeId) document.getElementById(activeId)?.scrollIntoView?.({ block: "nearest" });
  }, [activeId]);

  const chooseScope = (next: ScopeId) => {
    setScope(next);
    input.current?.focus();
  };

  const navigate = (url: string, newTab: boolean) => {
    if (newTab) {
      window.open(url, "_blank", "noopener");
      return;
    }
    const target = new URL(url, window.location.href);
    // The pages read their address when they load, so a new query on the same page loads it again.
    if (target.pathname === window.location.pathname && target.search) {
      window.location.assign(url);
    } else {
      router.push(url);
    }
    onClose();
  };

  const remember = (entry: SearchEntry) => {
    const next = addRecent(readRecent(), entry);
    writeRecent(next);
    setRecent(next);
  };

  const openItem = (item: Listed, newTab: boolean) => {
    if (item.type === "more") {
      chooseScope("icons");
      return;
    }
    if (item.type === "entry") {
      remember(item.entry);
      navigate(item.entry.url, newTab);
      return;
    }
    const { tile } = item;
    if (tile.kind === "kolam") {
      remember(tile.entry);
      navigate(tile.entry.url, newTab);
      return;
    }
    const url = `/icons?icon=${encodeURIComponent(tile.icon.name)}&pack=${pack}`;
    remember({ url, title: tile.icon.name, group: "icons", path: `Icons / ${packLabel}` });
    navigate(url, newTab);
  };

  const onChange = (value: string) => {
    if (scope === "all") {
      const parsed = parseScope(value, scopes);
      if (parsed) {
        setScope(parsed.scope);
        setQuery(parsed.rest);
        return;
      }
    }
    setQuery(value);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return;
    const key = event.key;
    if (gridMode && ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(key)) {
      event.preventDefault();
      const kolamCount = listed.filter(
        (item) => item.type === "tile" && item.tile.kind === "kolam",
      ).length;
      setHighlighted((index) =>
        Math.max(
          moveInGrid(
            index,
            key as "ArrowLeft" | "ArrowRight" | "ArrowUp" | "ArrowDown",
            [kolamCount, listed.length - kolamCount],
            columns,
          ),
          0,
        ),
      );
    } else if (key === "ArrowDown" || key === "ArrowUp") {
      event.preventDefault();
      setHighlighted((index) => moveHighlight(index, listed.length, key === "ArrowDown" ? 1 : -1));
    } else if (key === "Enter" && active) {
      event.preventDefault();
      openItem(active, event.metaKey || event.ctrlKey);
    } else if (key === "Backspace" && query === "" && scope !== "all") {
      event.preventDefault();
      setScope("all");
    } else if (
      key === "Delete" &&
      !term &&
      scope === "all" &&
      active?.type === "entry" &&
      active.section === "recent"
    ) {
      event.preventDefault();
      const next = removeRecent(recent, active.entry.url);
      writeRecent(next);
      setRecent(next);
      setHighlighted((index) => Math.min(index, Math.max(next.length - 1, 0)));
    }
  };

  // Sections in order, each with its rows' positions in the flat list.
  const groups: { key: string; heading: string; count?: number; items: number[] }[] = [];
  if (!gridMode) {
    listed.forEach((item, index) => {
      if (item.type === "tile") return;
      const last = groups.at(-1);
      if (last && last.key === item.section) last.items.push(index);
      else {
        groups.push({
          key: item.section,
          heading: item.heading,
          count: item.type === "entry" ? item.count : undefined,
          items: [index],
        });
      }
    });
  }

  const chips = chipScopes.filter((chip) => scopes.includes(chip) || chip === "all");
  const chipValue = scopeChip(scope);
  const label = scopeLabels[scope];
  const noResults = !gridMode && term !== "" && settled && listed.length === 0;
  const prefixHints = (["icons", "themes", "fonts"] as const).filter((each) =>
    scopes.includes(each),
  );
  const prefixOf = { icons: "icon:", themes: "theme:", fonts: "font:" } as const;
  const listId = `${id}-list`;

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-popover text-sm max-sm:h-full">
      <div className="flex h-14 shrink-0 items-center gap-3 px-4 text-muted-foreground">
        <SearchGlyph />
        {scope !== "all" ? (
          <span
            data-slot="search-token"
            className="inline-flex h-7 shrink-0 items-center gap-1 rounded-badge bg-accent-subtle ps-2 pe-1 font-medium text-accent-text text-sm"
          >
            <Icon name={scopeIcons[scope]} size="sm" />
            {label}
            <button
              type="button"
              aria-label={`Remove the ${label} filter`}
              onClick={() => chooseScope("all")}
              className={`inline-flex size-5 items-center justify-center rounded-xs hover:bg-hover pointer-coarse:size-touch-min ${focusRing}`}
            >
              <Icon name="x" size="sm" />
            </button>
          </span>
        ) : null}
        <input
          ref={input}
          role="combobox"
          aria-label={searchFieldLabel}
          aria-expanded="true"
          aria-controls={gridMode ? `${listId}-kolam ${listId}-pack` : listId}
          aria-autocomplete="list"
          aria-activedescendant={activeId}
          autoComplete="off"
          spellCheck={false}
          // biome-ignore lint/a11y/noAutofocus: the dialog exists to type a query; focus starts here.
          autoFocus
          placeholder={scope === "all" ? searchPlaceholder : `Filter ${label.toLowerCase()}`}
          value={query}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={onKeyDown}
          className="h-full min-w-0 flex-1 bg-transparent text-base text-foreground outline-none placeholder:text-placeholder"
        />
        <button
          type="button"
          onClick={onClose}
          className={`inline-flex h-6 shrink-0 items-center rounded-xs border border-input px-1.5 font-mono text-muted-foreground text-xs pointer-coarse:min-h-touch-min hover:bg-hover max-sm:hidden ${focusRing}`}
        >
          esc<span className="sr-only"> (close search)</span>
        </button>
        <Button variant="ghost" size="sm" onClick={onClose} className="sm:hidden">
          Cancel
        </Button>
      </div>
      <div className="shrink-0 overflow-x-auto border-border border-b px-4 pb-3 [scrollbar-width:none]">
        <FilterChips
          label="Search in"
          nowrap
          value={chipValue ?? ("" as ChipScope)}
          onChange={(next) => chooseScope(next)}
          chips={chips.map((chip) => ({
            id: chip,
            label: scopeLabels[chip],
            ...(counts ? { count: counts[chip], dimmed: counts[chip] === 0 } : {}),
          }))}
        />
      </div>
      <div role="status" className="sr-only">
        {term && (settled || gridMode) ? resultCountText(listed.length) : ""}
      </div>
      {gridMode ? (
        <IconGrid
          listId={listId}
          optionId={optionId}
          tiles={listed.flatMap((item) => (item.type === "tile" ? [item.tile] : []))}
          packTotal={packMatches.length}
          highlighted={highlighted}
          columns={columns}
          pack={pack}
          set={packSet}
          packLoad={packLoad?.state ?? "loading"}
          term={term}
          onPack={setPack}
          onRetry={() => loadPack(pack)}
          onHover={setHighlighted}
          onOpen={(index, newTab) => {
            const item = listed[index];
            if (item) openItem(item, newTab);
          }}
        />
      ) : (
        <div
          id={listId}
          role="listbox"
          aria-label="Results"
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2 empty:hidden sm:max-h-[min(60vh,34rem)]"
        >
          {groups.map((group) => (
            // biome-ignore lint/a11y/useSemanticElements: a group of options inside a listbox, not a form fieldset.
            <div
              key={group.key}
              role="group"
              aria-labelledby={`${id}-${group.key}`}
              className="flex flex-col pb-1"
            >
              <div
                role="presentation"
                className="flex h-8 items-end gap-1 px-2 pb-1.5 font-medium text-muted-foreground text-xs"
              >
                <span id={`${id}-${group.key}`}>{group.heading}</span>
                {group.count !== undefined ? <span aria-hidden="true">· {group.count}</span> : null}
              </div>
              {group.items.map((index) => {
                const item = listed[index];
                if (!item || item.type === "tile") return null;
                return item.type === "more" ? (
                  <MoreRow
                    key={`${group.key}-more`}
                    id={optionId(index)}
                    query={item.query}
                    packLabel={packLabel}
                    selected={index === highlighted}
                    onHover={() => setHighlighted(index)}
                    onOpen={() => openItem(item, false)}
                  />
                ) : (
                  <ResultRow
                    key={`${group.key}-${item.entry.url}`}
                    id={optionId(index)}
                    entry={item.entry}
                    term={term}
                    selected={index === highlighted}
                    onHover={() => setHighlighted(index)}
                    onOpen={(newTab) => openItem(item, newTab)}
                  />
                );
              })}
            </div>
          ))}
        </div>
      )}
      {noResults ? (
        <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
          <p className="font-medium text-foreground">
            No results for "{term}"{scope === "all" ? "" : ` in ${label}`}
          </p>
          <p className="text-muted-foreground text-xs">
            Try another word, or browse{" "}
            <Link href="/docs/components" onClick={onClose} className={proseLink}>
              All components
            </Link>
            .
          </p>
          {iconsOn ? (
            <>
              <p className="text-muted-foreground text-xs">
                Icons from the packs aren't searched until you ask.
              </p>
              <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  startIcon={<Icon name="search" />}
                  onClick={() => chooseScope("icons")}
                >
                  Search {packLabel} icons for "{term}"
                </Button>
                <Button variant="ghost" size="sm" render={<Link href="/icons" onClick={onClose} />}>
                  Browse all icons
                </Button>
              </div>
            </>
          ) : null}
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
        <span className="ms-auto flex items-center gap-1">
          {gridMode ? (
            <>
              <Kbd keys={["left"]} />
              <Kbd keys={["right"]} /> between icons
            </>
          ) : scope !== "all" ? (
            <>
              <kbd className="font-mono">⌫</kbd> removes the filter
            </>
          ) : !term && prefixHints.length > 0 ? (
            <>
              Narrow with
              {prefixHints.map((each) => (
                <code
                  key={each}
                  className="rounded-xs bg-muted px-1 font-mono text-foreground text-xs"
                >
                  {prefixOf[each]}
                </code>
              ))}
            </>
          ) : null}
        </span>
      </div>
    </div>
  );
}

/** The title with the first place it holds the query in bold. */
function Highlighted({ title, term }: { title: string; term: string }) {
  const at = term ? title.toLowerCase().indexOf(term.toLowerCase()) : -1;
  if (at < 0) return <>{title}</>;
  return (
    <>
      {title.slice(0, at)}
      <strong className="font-semibold">{title.slice(at, at + term.length)}</strong>
      {title.slice(at + term.length)}
    </>
  );
}

function ResultRow({
  id,
  entry,
  term,
  selected,
  onHover,
  onOpen,
}: {
  id: string;
  entry: SearchEntry;
  term: string;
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
      <ResultPicture entry={entry} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-foreground">
          <Highlighted title={entry.title} term={term} />
        </span>
        <span className="truncate text-muted-foreground text-xs">{entry.path}</span>
      </span>
      <BlockStatusBadge status={entry.status} />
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

/** The row under the Kolam icons that searches the whole pack. */
function MoreRow({
  id,
  query,
  packLabel,
  selected,
  onHover,
  onOpen,
}: {
  id: string;
  query: string;
  packLabel: string;
  selected: boolean;
  onHover: () => void;
  onOpen: () => void;
}) {
  return (
    // biome-ignore lint/a11y/useFocusableInteractive lint/a11y/useKeyWithClickEvents: focus stays in the search field, which moves through the options with aria-activedescendant and opens them with Enter.
    <div
      id={id}
      role="option"
      aria-selected={selected}
      data-slot="search-more"
      onMouseDown={(event) => event.preventDefault()}
      onPointerMove={() => {
        if (!selected) onHover();
      }}
      onClick={onOpen}
      className="flex min-h-14 cursor-pointer select-none items-center gap-3 rounded-control px-2.5 py-2 aria-selected:bg-hover"
    >
      <span
        aria-hidden="true"
        className="flex size-8 shrink-0 items-center justify-center rounded-xs border border-border border-dashed text-foreground"
      >
        <Icon name="search" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-muted-foreground">
          More <strong className="font-semibold text-foreground">{query}</strong> icons in{" "}
          {packLabel}
        </span>
        <span className="truncate text-muted-foreground text-xs">
          Searches the whole pack · icon:{query}
        </span>
      </span>
      <span aria-hidden="true" className="shrink-0 text-muted-foreground text-xs">
        {selected ? "↵" : "→"}
      </span>
    </div>
  );
}

export function SearchGlyph() {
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
