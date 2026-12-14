"use client";

import { Card } from "@internal/ui/components/card";
import { CopyButton } from "@internal/ui/components/copy-button";
import { InputGroup } from "@internal/ui/components/input-group";
import { Select, SelectItem } from "@internal/ui/components/select";
import { Slider } from "@internal/ui/components/slider";
import { focusRing } from "@internal/ui/system/control";
import { Icon, type IconPack, IconProvider, type KolamIconName } from "@kolamui/icons";
import {
  type BuiltInIconPackId,
  iconNames,
  iconPackInfo,
  isIconName,
  searchIcons,
} from "@kolamui/icons/data";
import { heroicons } from "@kolamui/icons/heroicons";
import { hugeicons } from "@kolamui/icons/hugeicons";
import { lucide } from "@kolamui/icons/lucide";
import { phosphor } from "@kolamui/icons/phosphor";
import { remix } from "@kolamui/icons/remix";
import { tabler } from "@kolamui/icons/tabler";
import { useWindowVirtualizer } from "@tanstack/react-virtual";
import {
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import {
  loadPackSet,
  type PackIcon,
  type PackSet,
  packIconCode,
  packIconSourceLine,
  searchPackIcons,
} from "@/lib/icon-pack-sets";
import {
  browserPacks,
  iconCode,
  iconJsx,
  iconSourceLine,
  packOptionLabel,
  strokeRange,
  svgDocument,
} from "@/lib/icon-pages";
import { iconPackStorageKey } from "@/lib/search";
import { AddressNotice } from "../site-pages/address-notice";
import { PackDrawing } from "./pack-drawing";

const packs: Readonly<Record<BuiltInIconPackId, IconPack>> = {
  lucide,
  phosphor,
  tabler,
  heroicons,
  remix,
  hugeicons,
};

/** A tile's height and the gap under it: every row of the grid is this tall. */
const tileHeight = 88;
const rowGap = 8;
const headingHeight = 44;

/** A tile: one of the Kolam names, or one of the pack's own drawings. */
type Tile = { kind: "kolam"; name: KolamIconName } | { kind: "pack"; icon: PackIcon };

const tileKey = (tile: Tile) =>
  tile.kind === "kolam" ? tile.name : `pack:${tile.icon.exportName}`;

interface Section {
  id: string;
  title: string;
  tiles: Tile[];
  /** The index of its first tile among all the tiles. */
  first: number;
}

/** A row of the grid: a section's heading, or up to `columns` of its tiles. */
type Row = { kind: "heading"; section: number } | { kind: "tiles"; section: number; from: number };

/** Tiles to a row: three on a phone, five from 640 px and seven from 1280 px. */
function useColumns(): number {
  const [columns, setColumns] = useState(7);
  useEffect(() => {
    const wide = window.matchMedia("(min-width: 1280px)");
    const medium = window.matchMedia("(min-width: 640px)");
    const update = () => setColumns(wide.matches ? 7 : medium.matches ? 5 : 3);
    update();
    wide.addEventListener("change", update);
    medium.addEventListener("change", update);
    return () => {
      wide.removeEventListener("change", update);
      medium.removeEventListener("change", update);
    };
  }, []);
  return columns;
}

/** Where focus goes from tile `index` for an arrow key: same column in the row above or below. */
function moveFrom(index: number, key: string, sections: Section[], columns: number): number {
  const total = sections.reduce((sum, section) => sum + section.tiles.length, 0);
  if (key === "ArrowRight") return Math.min(index + 1, total - 1);
  if (key === "ArrowLeft") return Math.max(index - 1, 0);
  const at = sections.findIndex(
    (section) => index >= section.first && index < section.first + section.tiles.length,
  );
  const section = sections[at];
  if (!section) return index;
  const place = index - section.first;
  const column = place % columns;
  if (key === "ArrowDown") {
    if (place + columns < section.tiles.length) return index + columns;
    const lastRow = Math.floor((section.tiles.length - 1) / columns);
    if (Math.floor(place / columns) < lastRow) return section.first + section.tiles.length - 1;
    const next = sections[at + 1];
    return next ? next.first + Math.min(column, next.tiles.length - 1) : index;
  }
  if (place - columns >= 0) return index - columns;
  const previous = sections[at - 1];
  if (!previous) return index;
  const lastRowStart = Math.floor((previous.tiles.length - 1) / columns) * columns;
  return previous.first + Math.min(lastRowStart + column, previous.tiles.length - 1);
}

/**
 * The icon browser: search by name or keyword, preview every pack and stroke width, and copy an
 * icon as JSX or SVG. It lists the Kolam names first, then the rest of the chosen pack, which
 * loads once that pack is picked; only the rows on screen are drawn. The pack here is a preview
 * only; it changes no project.
 */
export function IconBrowser() {
  const [query, setQuery] = useState("");
  const [pack, setPack] = useState<BuiltInIconPackId>("lucide");
  const [stroke, setStroke] = useState<number>(strokeRange.default);
  const [selected, setSelected] = useState<Tile>({ kind: "kolam", name: "calendar" });
  const [active, setActive] = useState<string>("calendar");
  const [sets, setSets] = useState<Partial<Record<BuiltInIconPackId, PackSet>>>({});
  const [svg, setSvg] = useState("");
  const outer = useRef<HTMLDivElement>(null);
  const preview = useRef<HTMLDivElement>(null);
  const focusAfterScroll = useRef<string | null>(null);
  const [scrollMargin, setScrollMargin] = useState(0);
  const strokeLabel = useId();
  const packId = useId();
  const columns = useColumns();

  const set = sets[pack];
  const label = iconPackInfo(pack).label;
  const kolamTiles: Tile[] = searchIcons(query, iconNames).map((name) => ({
    kind: "kolam",
    name: name as KolamIconName,
  }));
  const packTiles: Tile[] = set
    ? searchPackIcons(query, set.icons).map((icon) => ({ kind: "pack", icon }))
    : [];
  const sections: Section[] = [];
  for (const [id, title, tiles] of [
    ["kolam", `Works in every pack (${kolamTiles.length})`, kolamTiles],
    ["more", `More in ${label} (${packTiles.length})`, packTiles],
  ] as const) {
    if (tiles.length === 0) continue;
    const first = sections.reduce((sum, section) => sum + section.tiles.length, 0);
    sections.push({ id, title, tiles: [...tiles], first });
  }
  const tiles = sections.flatMap((section) => section.tiles);
  const keys = tiles.map(tileKey);
  // The tile that takes Tab: the active one while it is listed, otherwise the first.
  const tabStop = keys.includes(active) ? active : keys[0];

  const rows: Row[] = [];
  sections.forEach((section, index) => {
    rows.push({ kind: "heading", section: index });
    for (let from = 0; from < section.tiles.length; from += columns) {
      rows.push({ kind: "tiles", section: index, from });
    }
  });
  const tabStopRow = rows.findIndex((row) => {
    if (row.kind !== "tiles") return false;
    const start = (sections[row.section]?.first ?? 0) + row.from;
    const index = keys.indexOf(tabStop ?? "");
    return index >= start && index < start + columns;
  });

  const virtualizer = useWindowVirtualizer({
    count: rows.length,
    estimateSize: (index) =>
      rows[index]?.kind === "heading" ? headingHeight : tileHeight + rowGap,
    overscan: 4,
    scrollMargin,
    // The Tab stop's row stays drawn, so the grid keeps its one Tab stop while scrolled away.
    rangeExtractor: (range) => {
      const indexes: number[] = [];
      for (
        let index = Math.max(0, range.startIndex - range.overscan);
        index <= Math.min(range.count - 1, range.endIndex + range.overscan);
        index++
      ) {
        indexes.push(index);
      }
      if (tabStopRow >= 0 && !indexes.includes(tabStopRow)) indexes.push(tabStopRow);
      return indexes.sort((a, b) => a - b);
    },
  });

  // Rows change height only when the layout does, so their offsets are measured again then.
  useLayoutEffect(() => {
    virtualizer.measure();
  }, [columns, rows.length, virtualizer]);

  useLayoutEffect(() => {
    const update = () => {
      const top = outer.current?.getBoundingClientRect().top;
      if (top !== undefined) setScrollMargin(top + window.scrollY);
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  // The address names an icon (`?icon=`) and a pack (`?pack=`); a pack icon is selected once its
  // set has loaded. Anything the browser doesn't have opens the default, with a notice.
  const [notice, setNotice] = useState<string>();
  /** A pack icon the address names, found by name once the pack's set is in. */
  const [wantedPackIcon, setWantedPackIcon] = useState<string>();
  /** The tile the address picked, scrolled into view once its row is laid out. */
  const [scrollTo, setScrollTo] = useState<string>();
  const [fromUrl, setFromUrl] = useState(false);
  useLayoutEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const askedPack = params.get("pack");
    const askedIcon = params.get("icon");
    const knownPack = browserPacks.find((id) => id === askedPack);
    if (knownPack) setPack(knownPack);
    else if (askedPack) {
      setNotice(`Couldn't find the icon pack "${askedPack}", so this shows Lucide.`);
    }
    if (askedIcon && isIconName(askedIcon)) {
      setSelected({ kind: "kolam", name: askedIcon });
      setActive(askedIcon);
      setScrollTo(askedIcon);
    } else if (askedIcon && knownPack) {
      setWantedPackIcon(askedIcon);
    } else if (askedIcon) {
      setNotice(`Couldn't find the icon "${askedIcon}", so this shows calendar.`);
    }
    setFromUrl(true);
  }, []);

  useEffect(() => {
    if (!wantedPackIcon || !set) return;
    const icon = set.icons.find((item) => item.name === wantedPackIcon);
    if (icon) {
      setSelected({ kind: "pack", icon });
      setActive(`pack:${icon.exportName}`);
      setScrollTo(`pack:${icon.exportName}`);
    } else {
      setNotice(`Couldn't find the icon "${wantedPackIcon}" in ${label}, so this shows calendar.`);
    }
    setWantedPackIcon(undefined);
  }, [wantedPackIcon, set, label]);

  useEffect(() => {
    if (!scrollTo) return;
    const index = keys.indexOf(scrollTo);
    if (index < 0) return;
    const row = rows.findIndex((entry) => {
      if (entry.kind !== "tiles") return false;
      const start = (sections[entry.section]?.first ?? 0) + entry.from;
      return index >= start && index < start + columns;
    });
    if (row >= 0) virtualizer.scrollToIndex(row, { align: "center" });
    setScrollTo(undefined);
  });

  // The selected icon and the pack go back into the address without adding history entries, and
  // the pack is remembered for search.
  useEffect(() => {
    if (!fromUrl) return;
    const params = new URLSearchParams(window.location.search);
    params.delete("icon");
    params.delete("pack");
    const name = selected.kind === "kolam" ? selected.name : selected.icon.name;
    if (selected.kind === "pack" || name !== "calendar") params.set("icon", name);
    if (pack !== "lucide") params.set("pack", pack);
    const query = params.toString();
    const next = `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`;
    if (next !== `${window.location.pathname}${window.location.search}${window.location.hash}`) {
      window.history.replaceState(window.history.state, "", next);
    }
    try {
      window.localStorage.setItem(iconPackStorageKey, pack);
    } catch {
      // Storage may be off; search then starts from Lucide.
    }
  }, [selected, pack, fromUrl]);

  // The whole set of a pack loads once it is picked.
  useEffect(() => {
    if (sets[pack]) return;
    let current = true;
    loadPackSet(pack).then((loaded) => {
      if (current) setSets((previous) => ({ ...previous, [pack]: loaded }));
    });
    return () => {
      current = false;
    };
  }, [pack, sets]);

  // A pack icon of another pack can't stay selected.
  useEffect(() => {
    if (selected.kind === "pack" && !sets[pack]?.drawings.has(selected.icon.exportName)) {
      setSelected({ kind: "kolam", name: "calendar" });
    }
  }, [pack, selected, sets]);

  // "Copy SVG" copies the drawing on screen, in the current pack and stroke.
  useLayoutEffect(() => {
    const drawing = preview.current?.querySelector("svg");
    setSvg(drawing ? svgDocument(drawing) : "");
  }, [selected, pack, stroke]);

  // A tile scrolled into view by the keyboard takes focus once it is drawn.
  useEffect(() => {
    const key = focusAfterScroll.current;
    if (!key) return;
    const tile = outer.current?.querySelector<HTMLElement>(`[data-tile-key="${CSS.escape(key)}"]`);
    if (tile) {
      focusAfterScroll.current = null;
      tile.focus();
    }
  });

  const focusTile = (index: number) => {
    const key = keys[index];
    if (!key) return;
    setActive(key);
    const row = rows.findIndex((entry) => {
      if (entry.kind !== "tiles") return false;
      const start = (sections[entry.section]?.first ?? 0) + entry.from;
      return index >= start && index < start + columns;
    });
    const tile = outer.current?.querySelector<HTMLElement>(`[data-tile-key="${CSS.escape(key)}"]`);
    if (tile) {
      tile.focus();
      tile.scrollIntoView?.({ block: "nearest" });
    } else {
      focusAfterScroll.current = key;
      if (row >= 0) virtualizer.scrollToIndex(row, { align: "auto" });
    }
  };

  const onGridKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const index = keys.indexOf(tabStop ?? "");
    if (index < 0) return;
    if (["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp"].includes(event.key)) {
      event.preventDefault();
      focusTile(moveFrom(index, event.key, sections, columns));
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      focusTile(event.key === "Home" ? 0 : tiles.length - 1);
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      const tile = tiles[index];
      if (tile) setSelected(tile);
    }
  };

  const drawTile = (tile: Tile, size?: "lg") =>
    tile.kind === "kolam" ? (
      <Icon name={tile.name} size={size} strokeWidth={stroke} />
    ) : (
      <PackDrawing
        pack={pack}
        exportName={tile.icon.exportName}
        drawing={set?.drawings.get(tile.icon.exportName)}
        size={size === "lg" ? 20 : 64}
        strokeWidth={stroke}
      />
    );

  const items = virtualizer.getVirtualItems();
  const selectedKey = tileKey(selected);

  return (
    <IconProvider pack={packs[pack]}>
      <div className="flex flex-col gap-6">
        {notice ? <AddressNotice text={notice} onDismiss={() => setNotice(undefined)} /> : null}
        <Card className="flex flex-col gap-3 p-3 md:flex-row md:items-center md:gap-5">
          <InputGroup
            type="search"
            aria-label="Search icons"
            placeholder="Search icons"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            start={<Icon name="search" />}
            className="md:flex-1"
          />
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <div className="flex items-center gap-2">
              <label htmlFor={packId} className="text-muted-foreground text-sm">
                Pack
              </label>
              <Select
                id={packId}
                value={pack}
                onValueChange={(value) => setPack(value as BuiltInIconPackId)}
                className="w-44"
              >
                {browserPacks.map((id) => (
                  <SelectItem key={id} value={id}>
                    {packOptionLabel(id)}
                  </SelectItem>
                ))}
              </Select>
            </div>
            <div className="flex items-center gap-3">
              <span id={strokeLabel} className="text-muted-foreground text-sm">
                Stroke
              </span>
              <Slider
                aria-labelledby={strokeLabel}
                min={strokeRange.min}
                max={strokeRange.max}
                step={strokeRange.step}
                value={stroke}
                disabled={!iconPackInfo(pack).stroke}
                onValueChange={(next) => setStroke(Array.isArray(next) ? (next[0] ?? 2) : next)}
                className="w-28"
              />
              <output
                aria-labelledby={strokeLabel}
                data-testid="stroke-value"
                className="w-6 text-foreground text-sm tabular-nums"
              >
                {stroke}
              </output>
            </div>
          </div>
        </Card>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
          <div className="flex min-w-0 flex-col gap-3">
            <p className="sr-only" aria-live="polite">
              {set ? "" : `Loading every ${label} icon…`}
            </p>
            {tiles.length === 0 && set ? (
              <p className="py-10 text-center text-muted-foreground text-sm">
                No icons match "{query}".
              </p>
            ) : (
              // One Tab stop across both lists; arrow keys move between tiles and Enter shows the
              // tile in the panel.
              <div
                ref={outer}
                data-testid="icon-grid"
                className="relative w-full"
                style={{ height: virtualizer.getTotalSize() }}
              >
                {sections.map((section, sectionIndex) => {
                  const headingRow = rows.findIndex(
                    (row) => row.kind === "heading" && row.section === sectionIndex,
                  );
                  const start =
                    (virtualizer.measurementsCache[headingRow]?.start ?? 0) - scrollMargin;
                  const end =
                    (virtualizer.measurementsCache[
                      rows.findLastIndex((row) => row.section === sectionIndex)
                    ]?.end ?? 0) - scrollMargin;
                  const headingId = `${packId}-${section.id}`;
                  return (
                    <SectionList
                      key={section.id}
                      headingId={headingId}
                      title={section.title}
                      top={start}
                      height={end - start}
                      onKeyDown={onGridKey}
                    >
                      {items
                        .filter((item) => {
                          const row = rows[item.index];
                          return row?.kind === "tiles" && row.section === sectionIndex;
                        })
                        .map((item) => {
                          const row = rows[item.index] as Extract<Row, { kind: "tiles" }>;
                          const rowTiles = section.tiles.slice(row.from, row.from + columns);
                          return (
                            <div
                              key={item.key}
                              className="absolute inset-x-0 grid gap-2"
                              style={{
                                top: item.start - scrollMargin - start - headingHeight,
                                gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
                              }}
                            >
                              {rowTiles.map((tile, place) => {
                                const key = tileKey(tile);
                                const name = tile.kind === "kolam" ? tile.name : tile.icon.name;
                                return (
                                  <div
                                    key={key}
                                    role="option"
                                    aria-selected={selectedKey === key}
                                    aria-posinset={row.from + place + 1}
                                    aria-setsize={section.tiles.length}
                                    data-tile-key={key}
                                    {...(tile.kind === "kolam"
                                      ? { "data-icon-tile": tile.name }
                                      : { "data-pack-tile": tile.icon.exportName })}
                                    tabIndex={key === tabStop ? 0 : -1}
                                    onFocus={() => setActive(key)}
                                    onClick={() => {
                                      setActive(key);
                                      setSelected(tile);
                                    }}
                                    onKeyDown={() => undefined}
                                    style={{ height: tileHeight }}
                                    className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-card border border-border bg-surface px-2 text-foreground transition-colors duration-(--duration-fast) ease-standard hover:bg-muted aria-selected:border-foreground ${focusRing}`}
                                  >
                                    {drawTile(tile, "lg")}
                                    <span className="max-w-full text-center font-mono text-muted-foreground text-xs leading-tight [overflow-wrap:anywhere]">
                                      {name}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          );
                        })}
                    </SectionList>
                  );
                })}
              </div>
            )}
          </div>

          <DetailPanel
            tile={selected}
            pack={pack}
            preview={preview}
            drawing={drawTile(selected)}
            svg={svg}
          />
        </div>
      </div>
    </IconProvider>
  );
}

/** A section of the grid: its heading, then a list box of its tiles. */
function SectionList({
  headingId,
  title,
  top,
  height,
  onKeyDown,
  children,
}: {
  headingId: string;
  title: string;
  top: number;
  height: number;
  onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => void;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={headingId}
      className="absolute inset-x-0"
      style={{ top, height: Math.max(height, 0) }}
    >
      <h2
        id={headingId}
        className="flex items-center font-medium text-foreground text-sm"
        style={{ height: headingHeight }}
      >
        {title}
      </h2>
      <div
        role="listbox"
        aria-labelledby={headingId}
        aria-orientation="horizontal"
        tabIndex={-1}
        onKeyDown={onKeyDown}
        className="relative"
        style={{ height: Math.max(height - headingHeight, 0) }}
      >
        {children}
      </div>
    </section>
  );
}

/** The selected icon, large, with where it comes from, its code and the copy buttons. */
function DetailPanel({
  tile,
  pack,
  preview,
  drawing,
  svg,
}: {
  tile: Tile;
  pack: BuiltInIconPackId;
  preview: React.RefObject<HTMLDivElement | null>;
  drawing: ReactNode;
  svg: string;
}) {
  const name = tile.kind === "kolam" ? tile.name : tile.icon.name;
  const code =
    tile.kind === "kolam" ? iconCode(tile.name, pack) : packIconCode(pack, tile.icon.exportName);
  return (
    <Card
      aria-label={`${name} icon`}
      render={<section />}
      className="flex flex-col gap-4 p-5 lg:sticky lg:top-20"
    >
      <div
        ref={preview}
        data-testid="icon-preview"
        className="flex h-36 items-center justify-center rounded-card bg-background-sunken text-foreground [&_svg]:size-16"
      >
        {drawing}
      </div>
      <div className="flex flex-col gap-1">
        <h2 className="font-mono text-base text-foreground">{name}</h2>
        <p data-testid="icon-source" className="text-muted-foreground text-sm">
          {tile.kind === "kolam" ? iconSourceLine(tile.name, pack) : packIconSourceLine(pack)}
        </p>
      </div>
      <pre className="whitespace-pre-wrap break-words rounded-card bg-code-surface p-3 font-mono text-code-text text-xs leading-relaxed">
        <code>{code}</code>
      </pre>
      <div className="grid grid-cols-2 gap-2">
        <CopyButton
          value={tile.kind === "kolam" ? iconJsx(tile.name) : code}
          label="Copy JSX"
          className="w-full [&>button]:h-control [&>button]:w-full [&>button]:text-sm"
        />
        <CopyButton
          value={svg}
          label="Copy SVG"
          disabled={!svg}
          className="w-full [&>button]:h-control [&>button]:w-full [&>button]:text-sm"
        />
      </div>
    </Card>
  );
}
