"use client";

import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@internal/ui/components/dialog";
import { Input } from "@internal/ui/components/input";
import { useFetchSearch } from "fumadocs-core/search/client/fetch";
import Link from "next/link";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { SearchIcon } from "./icons";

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

/** Holds the one docs search dialog of the page and opens it on ⌘K or Ctrl K. */
export function SearchProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const openSearch = useCallback((initial = "") => {
    setQuery(initial);
    setOpen(true);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === "k") {
        event.preventDefault();
        openSearch();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [openSearch]);

  const controls = useMemo(() => ({ openSearch }), [openSearch]);
  return (
    <SearchContext value={controls}>
      {children}
      <Dialog open={open} onOpenChange={setOpen} adaptive="dialog">
        {open ? <SearchPanel initialQuery={query} onNavigate={() => setOpen(false)} /> : null}
      </Dialog>
    </SearchContext>
  );
}

function SearchPanel({
  initialQuery,
  onNavigate,
}: {
  initialQuery: string;
  onNavigate: () => void;
}) {
  const { search, onSearchChange, data, isLoading } = useFetchSearch({ delayMs: 150 });
  // The query the dialog opened with is typed in once; after that the field is the visitor's.
  const prefilled = useRef(false);
  useEffect(() => {
    if (prefilled.current) return;
    prefilled.current = true;
    onSearchChange(initialQuery);
  }, [initialQuery, onSearchChange]);

  const results = (data?.items ?? []).flatMap((item) => ("rows" in item ? item.rows : [item]));
  return (
    // On a phone the search fills the screen.
    <DialogContent className="max-sm:top-0 max-sm:left-0 max-sm:h-dvh max-sm:max-h-none max-sm:w-full max-sm:max-w-none max-sm:translate-none max-sm:rounded-none max-sm:border-0">
      <DialogHeader>
        <DialogTitle>Search docs</DialogTitle>
      </DialogHeader>
      <DialogBody className="flex flex-col gap-3">
        <Input
          // A plain text field, so Esc closes the dialog instead of only clearing the field.
          type="text"
          role="searchbox"
          aria-label="Search docs"
          placeholder="Search docs"
          autoFocus
          start={<SearchIcon />}
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
        />
        <div aria-live="polite" className="min-h-6 text-muted-foreground text-sm">
          {search && !isLoading && data && results.length === 0 ? "No results" : null}
        </div>
        {results.length > 0 ? (
          <ul aria-label="Results" className="flex flex-col gap-1">
            {results.slice(0, 20).map((result) => (
              <li key={result.id}>
                <Link
                  href={result.url}
                  onClick={onNavigate}
                  className="flex min-h-touch-min flex-col justify-center rounded-control px-3 py-2 hover:bg-hover focus-visible:shadow-focus-ring focus-visible:outline-none"
                >
                  <span className="text-foreground">{result.content}</span>
                  {result.breadcrumbs?.length ? (
                    <span className="text-muted-foreground text-xs">
                      {result.breadcrumbs.join(" / ")}
                    </span>
                  ) : null}
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </DialogBody>
    </DialogContent>
  );
}
