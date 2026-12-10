"use client";

import { Card } from "@internal/ui/components/card";
import { CopyButton } from "@internal/ui/components/copy-button";
import { InputGroup } from "@internal/ui/components/input-group";
import { NativeSelect } from "@internal/ui/components/native-select";
import { Slider } from "@internal/ui/components/slider";
import { focusRing } from "@internal/ui/system/control";
import { Icon, type IconPack, IconProvider, type KolamIconName } from "@kolamui/icons";
import { type BuiltInIconPackId, iconNames, iconPackInfo, searchIcons } from "@kolamui/icons/data";
import { heroicons } from "@kolamui/icons/heroicons";
import { hugeicons } from "@kolamui/icons/hugeicons";
import { lucide } from "@kolamui/icons/lucide";
import { phosphor } from "@kolamui/icons/phosphor";
import { remix } from "@kolamui/icons/remix";
import { tabler } from "@kolamui/icons/tabler";
import { type KeyboardEvent, useId, useLayoutEffect, useRef, useState } from "react";
import {
  browserPacks,
  iconCode,
  iconJsx,
  iconSourceLine,
  packOptionLabel,
  strokeRange,
  svgDocument,
} from "@/lib/icon-pages";

const packs: Readonly<Record<BuiltInIconPackId, IconPack>> = {
  lucide,
  phosphor,
  tabler,
  heroicons,
  remix,
  hugeicons,
};

/** How many tiles sit in one row of the grid, read from the layout. */
function columnsOf(grid: HTMLElement): number {
  const tiles = [...grid.querySelectorAll<HTMLElement>("[role=option]")];
  const top = tiles[0]?.offsetTop;
  const columns = tiles.filter((tile) => tile.offsetTop === top).length;
  return Math.max(1, columns);
}

/**
 * The icon browser: search by name or keyword, preview every pack and stroke width, and copy an
 * icon as JSX or SVG. The pack here is a preview only; it changes no project.
 */
export function IconBrowser() {
  const [query, setQuery] = useState("");
  const [pack, setPack] = useState<BuiltInIconPackId>("lucide");
  const [stroke, setStroke] = useState<number>(strokeRange.default);
  const [selected, setSelected] = useState<KolamIconName>("calendar");
  const [active, setActive] = useState<string>("calendar");
  const [svg, setSvg] = useState("");
  const grid = useRef<HTMLDivElement>(null);
  const preview = useRef<HTMLDivElement>(null);
  const strokeLabel = useId();
  const packId = useId();

  const names = searchIcons(query, iconNames);
  const strokes = iconPackInfo(pack).stroke;
  // The tile that takes Tab: the active one while it is listed, otherwise the first.
  const tabStop = names.includes(active) ? active : names[0];

  // "Copy SVG" copies the drawing on screen, in the current pack and stroke.
  useLayoutEffect(() => {
    const drawing = preview.current?.querySelector("svg");
    setSvg(drawing ? svgDocument(drawing) : "");
  }, [selected, pack, stroke]);

  const focusTile = (name: string) => {
    setActive(name);
    grid.current?.querySelector<HTMLElement>(`[data-icon-tile="${name}"]`)?.focus();
  };

  const onGridKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const index = names.indexOf(tabStop ?? "");
    if (index < 0 || !grid.current) return;
    const columns = columnsOf(grid.current);
    const moves: Record<string, number> = {
      ArrowRight: 1,
      ArrowLeft: -1,
      ArrowDown: columns,
      ArrowUp: -columns,
    };
    if (event.key in moves) {
      event.preventDefault();
      const next = names[index + (moves[event.key] ?? 0)];
      if (next) focusTile(next);
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      const next = event.key === "Home" ? names[0] : names.at(-1);
      if (next) focusTile(next);
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      setSelected(names[index] as KolamIconName);
    }
  };

  return (
    <IconProvider pack={packs[pack]}>
      <div className="flex flex-col gap-6">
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
              <NativeSelect
                id={packId}
                value={pack}
                onChange={(event) => setPack(event.target.value as BuiltInIconPackId)}
                className="w-44"
              >
                {browserPacks.map((id) => (
                  <option key={id} value={id}>
                    {packOptionLabel(id)}
                  </option>
                ))}
              </NativeSelect>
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
                disabled={!strokes}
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
          {names.length === 0 ? (
            <p className="py-10 text-center text-muted-foreground text-sm">
              No icons match "{query}".
            </p>
          ) : (
            // One Tab stop; arrow keys move between tiles and Enter shows the tile in the panel.
            <div
              ref={grid}
              role="listbox"
              aria-label="Icons"
              aria-orientation="horizontal"
              tabIndex={-1}
              onKeyDown={onGridKey}
              className="grid grid-cols-3 gap-2 sm:grid-cols-5 xl:grid-cols-7"
            >
              {names.map((name) => (
                <div
                  key={name}
                  role="option"
                  aria-selected={selected === name}
                  data-icon-tile={name}
                  tabIndex={name === tabStop ? 0 : -1}
                  onFocus={() => setActive(name)}
                  onClick={() => {
                    setActive(name);
                    setSelected(name as KolamIconName);
                  }}
                  onKeyDown={() => undefined}
                  className={`flex cursor-pointer flex-col items-center gap-2 rounded-card border border-border bg-surface px-2 py-4 text-foreground transition-colors duration-(--duration-fast) ease-standard hover:bg-muted aria-selected:border-foreground ${focusRing}`}
                >
                  <Icon name={name as KolamIconName} size="lg" strokeWidth={stroke} />
                  <span className="max-w-full truncate font-mono text-muted-foreground text-xs">
                    {name}
                  </span>
                </div>
              ))}
            </div>
          )}

          <Card
            aria-label={`${selected} icon`}
            render={<section />}
            className="flex flex-col gap-4 p-5 lg:sticky lg:top-20"
          >
            <div
              ref={preview}
              data-testid="icon-preview"
              className="flex h-36 items-center justify-center rounded-card bg-background-sunken text-foreground [&_svg]:size-16"
            >
              <Icon name={selected} strokeWidth={stroke} />
            </div>
            <div className="flex flex-col gap-1">
              <h2 className="font-mono text-base text-foreground">{selected}</h2>
              <p data-testid="icon-source" className="text-muted-foreground text-sm">
                {iconSourceLine(selected, pack)}
              </p>
            </div>
            <pre className="whitespace-pre-wrap break-words rounded-card bg-code-surface p-3 font-mono text-code-text text-xs leading-relaxed">
              <code>{iconCode(selected, pack)}</code>
            </pre>
            <div className="grid grid-cols-2 gap-2">
              <CopyButton
                value={iconJsx(selected)}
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
        </div>
      </div>
    </IconProvider>
  );
}
