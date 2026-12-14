"use client";

import { Button } from "@internal/ui/components/button";
import { Icon, type KolamIconName } from "@internal/ui/components/icon";
import { Select, SelectItem } from "@internal/ui/components/select";
import { Skeleton } from "@internal/ui/components/skeleton";
import { Spinner } from "@internal/ui/components/spinner";
import { focusRing } from "@internal/ui/system/control";
import { type BuiltInIconPackId, iconPackInfo } from "@kolamui/icons/data";
import { lazy, type ReactNode, Suspense } from "react";
import { type PackIcon, type PackSet, packSetSizes } from "../../lib/icon-pack-sets";
import { browserPacks, packOptionLabel } from "../../lib/icon-pages";
import type { SearchEntry } from "../../lib/search";

/** A pack's own drawings load with the pack, so the component that draws them does too. */
const PackDrawing = lazy(() =>
  import("../icons/pack-drawing").then((module) => ({ default: module.PackDrawing })),
);

/** A tile of the icon grid: a Kolam name, or one of the pack's own drawings. */
export type IconTile =
  | { kind: "kolam"; name: string; entry: SearchEntry }
  | { kind: "pack"; icon: PackIcon };

/** At most this many of the pack's tiles show; the rest are a link away, on /icons. */
export const packTileLimit = 160;

const tileClass =
  "flex h-16 min-w-0 cursor-pointer select-none flex-col items-center justify-center gap-1.5 rounded-control px-1 text-foreground aria-selected:bg-hover";

/**
 * The Icons scope: the Kolam icons that match ("Works in every pack"), then the matching drawings
 * of the chosen pack ("More in Lucide"), eight to a row. The pack's set loads on first use with a
 * spinner and placeholder tiles of the same size, so nothing moves when it arrives.
 */
export function IconGrid({
  listId,
  optionId,
  tiles,
  packTotal,
  highlighted,
  columns,
  pack,
  set,
  packLoad,
  term,
  onPack,
  onRetry,
  onHover,
  onOpen,
}: {
  listId: string;
  optionId: (index: number) => string;
  tiles: readonly IconTile[];
  /** How many of the pack's drawings match, before the limit. */
  packTotal: number;
  highlighted: number;
  columns: number;
  pack: BuiltInIconPackId;
  set: PackSet | undefined;
  packLoad: "loading" | "loaded" | "failed";
  term: string;
  onPack: (pack: BuiltInIconPackId) => void;
  onRetry: () => void;
  onHover: (index: number) => void;
  onOpen: (index: number, newTab: boolean) => void;
}) {
  const label = iconPackInfo(pack).label;
  const kolam = tiles.filter((tile) => tile.kind === "kolam");
  const grid = { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` };
  const tile = (item: IconTile, index: number) => {
    const name = item.kind === "kolam" ? item.name : item.icon.name;
    return (
      // biome-ignore lint/a11y/useFocusableInteractive lint/a11y/useKeyWithClickEvents: focus stays in the search field, which moves through the tiles with aria-activedescendant and opens them with Enter.
      <div
        key={item.kind === "kolam" ? item.name : `pack:${item.icon.exportName}`}
        id={optionId(index)}
        role="option"
        aria-selected={index === highlighted}
        aria-label={name}
        data-search-tile={item.kind}
        onMouseDown={(event) => event.preventDefault()}
        onPointerMove={() => {
          if (index !== highlighted) onHover(index);
        }}
        onClick={(event) => onOpen(index, event.metaKey || event.ctrlKey)}
        className={tileClass}
      >
        {item.kind === "kolam" ? (
          <Icon name={item.name as KolamIconName} size="lg" />
        ) : (
          <Suspense fallback={<span className="size-5" />}>
            <PackDrawing
              pack={pack}
              exportName={item.icon.exportName}
              drawing={set?.drawings.get(item.icon.exportName)}
              size={20}
              strokeWidth={2}
            />
          </Suspense>
        )}
        <span className="w-full truncate text-center text-muted-foreground text-xs">{name}</span>
      </div>
    );
  };

  let body: ReactNode;
  if (packLoad === "failed") {
    body = (
      <div className="flex items-center gap-3 px-2 py-4 text-muted-foreground">
        <span>Couldn't load {label}.</span>
        <Button variant="outline" size="sm" onClick={onRetry}>
          Try again
        </Button>
      </div>
    );
  } else if (packLoad === "loading") {
    body = (
      // The placeholders sit where the tiles will, so nothing moves when the set arrives.
      <div aria-busy="true" className="relative">
        <div className="absolute inset-x-0 top-5 z-10 flex justify-center">
          <span className="flex items-center gap-2 rounded-md border bg-popover px-3 py-1.5 text-muted-foreground shadow-sm">
            <Spinner size="sm" delay={0} label={`Loading the ${label} set`} />
            <span>
              Loading the {label} set · {packSetSizes[pack].toLocaleString("en")} icons
            </span>
          </span>
        </div>
        <div className="grid gap-1" style={grid}>
          {Array.from({ length: columns * 2 }, (_, index) => (
            <div key={index} className="flex h-16 flex-col items-center justify-center gap-2">
              <Skeleton width={20} height={20} />
              <Skeleton width="70%" height={6} />
            </div>
          ))}
        </div>
      </div>
    );
  } else if (packTotal === 0) {
    body = (
      <p className="px-2 py-4 text-muted-foreground">
        No {label} icons match "{term}".
      </p>
    );
  } else {
    body = (
      <>
        <div
          id={`${listId}-pack`}
          role="listbox"
          aria-label={`More in ${label}`}
          className="grid gap-1"
          style={grid}
        >
          {tiles.map((item, index) => (item.kind === "pack" ? tile(item, index) : null))}
        </div>
        {packTotal > packTileLimit ? (
          <a
            href={`/icons?pack=${pack}`}
            className={`mx-2 mt-2 inline-flex text-foreground text-xs underline underline-offset-2 ${focusRing}`}
          >
            See all {packTotal.toLocaleString("en")} in Icons
          </a>
        ) : null}
      </>
    );
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2 sm:max-h-[min(60vh,34rem)]">
      {kolam.length > 0 ? (
        <section aria-label="Works in every pack" className="flex flex-col pb-2">
          <div className="flex h-8 items-end justify-between px-2 pb-1.5 font-medium text-muted-foreground text-xs">
            <span>Works in every pack · {kolam.length}</span>
            <span className="font-normal">Kolam names</span>
          </div>
          <div
            id={`${listId}-kolam`}
            role="listbox"
            aria-label="Works in every pack"
            className="grid gap-1"
            style={grid}
          >
            {tiles.map((item, index) => (item.kind === "kolam" ? tile(item, index) : null))}
          </div>
        </section>
      ) : null}
      <section aria-label={`More in ${label}`} className="flex flex-col">
        <div className="flex min-h-10 items-center justify-between gap-2 px-2 pb-1.5 font-medium text-muted-foreground text-xs">
          <span>
            More in {label} · {packLoad === "loaded" ? packTotal.toLocaleString("en") : "…"}
          </span>
          <span className="flex items-center gap-2 font-normal">
            Pack
            <Select
              aria-label="Pack"
              size="sm"
              value={pack}
              onValueChange={(value) => onPack(value as BuiltInIconPackId)}
              className="w-36"
            >
              {browserPacks.map((id) => (
                <SelectItem key={id} value={id}>
                  {packOptionLabel(id)}
                </SelectItem>
              ))}
            </Select>
          </span>
        </div>
        {body}
      </section>
    </div>
  );
}
