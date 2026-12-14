"use client";

import { Badge } from "@internal/ui/components/badge";
import { Button } from "@internal/ui/components/button";
import { Input } from "@internal/ui/components/input";
import { Select, SelectGroup, SelectItem } from "@internal/ui/components/select";
import { focusRing } from "@internal/ui/system/control";
import { type ComponentType, useEffect, useMemo, useState } from "react";
import { FilterChips } from "@/components/site-pages/filter-chips";
import { type GalleryChipId, type GalleryGroup, galleryChips, shownGroups } from "@/lib/gallery";
import { ExampleCard } from "./example-card";
import type { BlockLoader } from "./lazy-preview";

function SearchIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}

/**
 * The example in view: the last one whose top has passed a line a quarter of the way down the
 * window, or the first one before any has.
 */
function useInView(names: readonly string[]): string | undefined {
  const [current, setCurrent] = useState<string | undefined>(names[0]);
  useEffect(() => {
    if (names.length === 0) return;
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const line = window.innerHeight / 4;
        let found = names[0];
        for (const name of names) {
          const element = document.getElementById(name);
          if (element && element.getBoundingClientRect().top <= line) found = name;
        }
        setCurrent(found);
      });
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [names]);
  return current;
}

/** Stands in for a block the gallery doesn't have, and fails loudly when it is needed. */
const missingBlock: BlockLoader = () => Promise.reject(new Error("The gallery has no such block."));

/** Scrolls to an example and puts its name in the address, as a link to it would. */
function goTo(name: string) {
  const element = document.getElementById(name);
  if (!element) return;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  element.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  window.history.replaceState(window.history.state, "", `#${name}`);
}

/**
 * A data gallery: chips for each group and the new examples, a filter field, a rail of every
 * example on a wide screen (a Jump to select below 1024 px) and the example cards by group.
 * `blocks` loads each example's live block by name; the first `serverRendered` examples are served
 * with their block as a static preview, the rest with `placeholder` until they near the window.
 */
export function Gallery({
  groups,
  blocks,
  serverRendered,
  placeholder,
  label,
}: {
  groups: GalleryGroup[];
  blocks: Readonly<Record<string, BlockLoader>>;
  serverRendered: number;
  placeholder: ComponentType<{ name: string }>;
  /** What the examples are, for the chips' and rail's names: "Table examples". */
  label: string;
}) {
  const [chip, setChip] = useState<GalleryChipId>("all");
  const [text, setText] = useState("");
  const chips = useMemo(() => galleryChips(groups), [groups]);
  const shown = useMemo(() => shownGroups(groups, chip, text), [groups, chip, text]);
  const names = useMemo(
    () => shown.flatMap((group) => group.examples.map((example) => example.name)),
    [shown],
  );
  const current = useInView(names);
  const served = useMemo(
    () =>
      new Set(
        groups
          .flatMap((group) => group.examples.map((example) => example.name))
          .slice(0, serverRendered),
      ),
    [groups, serverRendered],
  );
  // Marks the gallery once it has hydrated; each preview marks itself live once its block has.
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);

  // An address naming an example that a chip or the filter hides shows every example again.
  useEffect(() => {
    const name = decodeURIComponent(window.location.hash.slice(1));
    if (name && document.getElementById(name) === null) {
      setChip("all");
      setText("");
    }
  }, []);

  const clear = () => {
    setChip("all");
    setText("");
  };

  return (
    <div
      data-slot="gallery"
      data-ready={ready || undefined}
      className="flex min-w-0 flex-col gap-6"
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="-mx-4 min-w-0 overflow-x-auto px-4 lg:mx-0 lg:px-0">
          <FilterChips label={label} chips={chips} value={chip} onChange={setChip} nowrap />
        </div>
        <Input
          type="search"
          size="sm"
          aria-label="Filter examples"
          placeholder="Filter examples…"
          start={<SearchIcon />}
          value={text}
          onChange={(event) => setText(event.target.value)}
          className="w-full lg:max-w-48 lg:shrink-0"
        />
      </div>
      {names.length > 0 ? (
        <Select
          aria-label="Jump to"
          value={current ?? names[0]}
          onValueChange={goTo}
          className="lg:hidden"
        >
          {shown.map((group) => (
            <SelectGroup key={group.id} label={group.title}>
              {group.examples.map((example) => (
                <SelectItem key={example.name} value={example.name}>
                  {`Jump to: ${example.label}`}
                </SelectItem>
              ))}
            </SelectGroup>
          ))}
        </Select>
      ) : null}
      <div className="grid min-w-0 gap-10 lg:grid-cols-[13.5rem_minmax(0,1fr)]">
        <nav
          aria-label={label}
          className="sticky top-22 hidden max-h-[calc(100dvh-6.5rem)] self-start overflow-y-auto pe-2 lg:block"
        >
          {shown.map((group) => (
            <div key={group.id} className="mb-4">
              <p className="px-2.5 pb-1.5 font-medium text-muted-foreground text-xs uppercase tracking-wide">
                {group.title}
              </p>
              <ul className="flex flex-col">
                {group.examples.map((example) => (
                  <li key={example.name}>
                    <a
                      href={`#${example.name}`}
                      aria-current={current === example.name ? "location" : undefined}
                      onClick={(event) => {
                        event.preventDefault();
                        goTo(example.name);
                      }}
                      className={`flex items-center justify-between gap-2 rounded-control px-2.5 py-1.5 text-muted-foreground text-sm hover:bg-hover hover:text-foreground aria-[current]:bg-muted aria-[current]:font-medium aria-[current]:text-foreground ${focusRing}`}
                    >
                      {example.label}
                      {example.isNew ? (
                        <Badge variant="accent" size="sm">
                          New
                        </Badge>
                      ) : null}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <div className="flex min-w-0 flex-col gap-12">
          {shown.length === 0 ? (
            <div
              data-slot="gallery-empty"
              className="flex flex-col items-center gap-3 rounded-card border border-border border-dashed p-10 text-center"
            >
              <p className="font-medium text-foreground">No examples match</p>
              <Button variant="outline" size="sm" onClick={clear}>
                Clear filter
              </Button>
            </div>
          ) : (
            shown.map((group) => (
              <section
                key={group.id}
                aria-labelledby={`group-${group.id}`}
                className="flex min-w-0 flex-col gap-5"
              >
                <div className="flex flex-col gap-1">
                  <h2
                    id={`group-${group.id}`}
                    className="font-semibold text-foreground text-xl tracking-tight"
                  >
                    {group.title}
                  </h2>
                  <p className="text-muted-foreground text-sm">{group.description}</p>
                </div>
                {group.examples.map((example) => (
                  <ExampleCard
                    key={example.name}
                    example={example}
                    load={blocks[example.name] ?? missingBlock}
                    serverRendered={served.has(example.name)}
                    placeholder={placeholder}
                  />
                ))}
              </section>
            ))
          )}
        </div>
      </div>
      <p role="status" className="sr-only">
        {text || chip !== "all"
          ? `${names.length} ${names.length === 1 ? "example" : "examples"} shown`
          : ""}
      </p>
    </div>
  );
}
