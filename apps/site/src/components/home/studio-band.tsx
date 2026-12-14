"use client";

import { Badge } from "@internal/ui/components/badge";
import { Button } from "@internal/ui/components/button";
import { Card } from "@internal/ui/components/card";
import { Icon } from "@internal/ui/components/icon";
import { Input } from "@internal/ui/components/input";
import { Select, SelectItem } from "@internal/ui/components/select";
import { Slider } from "@internal/ui/components/slider";
import Link from "next/link";
import { type CSSProperties, useRef } from "react";
import { Window } from "./bento/window";
import { homeLinks, studioBand } from "./content";
import { ArrowRightIcon } from "./icons";
import { type Beat, Pointer, useLoop } from "./motion";
import { eyebrow, sectionLead, sectionTitle, wrap } from "./styles";

/** A tint of an accent on the surface, for its badge and the quiet bars. */
const tint = (colour: string) => `color-mix(in oklab, ${colour} 18%, var(--surface))`;

/** The accents the Studio window offers, from the chart tokens so every theme has them. */
export const studioAccents = [
  { name: "Kolam", colour: "var(--chart-1)" },
  { name: "Peacock", colour: "var(--chart-2)" },
  { name: "Indigo", colour: "var(--chart-3)" },
  { name: "Turmeric", colour: "var(--chart-4)" },
  { name: "Kumkum", colour: "var(--chart-5)" },
].map((accent) => ({ ...accent, subtle: tint(accent.colour) }));

interface StudioState {
  accent: number;
  radius: number;
  exported: boolean;
  copied: boolean;
}

/**
 * The Studio window's task: a new accent is picked, the radius is dragged from 8 to 16 while the
 * preview's corners follow, Export opens the sheet and its command is copied.
 */
export const studioScript = {
  initial: { accent: 0, radius: 8, exported: false, copied: false },
  finished: { accent: 1, radius: 16, exported: true, copied: true },
  length: 14_000,
  beats: [
    { at: 0, point: "rest" },
    { at: 800, point: "swatch-1" },
    { at: 1400, press: true, set: { accent: 1 } },
    { at: 2200, point: "[data-slot=studio-radius] [role=slider]" },
    { at: 2800, press: true },
    ...[9, 10, 11, 12, 13, 14, 15, 16].map((radius, index) => ({
      at: 3000 + index * 140,
      set: { radius },
    })),
    { at: 4600, point: "export" },
    { at: 5200, press: true, set: { exported: true } },
    { at: 6000, point: "copy" },
    { at: 6600, press: true, set: { copied: true } },
    { at: 7300, point: "rest" },
  ] satisfies Beat<StudioState>[],
};

/**
 * The Studio band: the copy and buttons, beside a Studio window drawn with the real Select,
 * Slider, Card and Button, with the chosen accent and radius scoped to the window. On a phone the
 * window becomes the panel alone. The window is a picture: nothing in it takes focus.
 */
export function StudioBand({ seePro }: { seePro: boolean }) {
  const picture = useRef<HTMLDivElement>(null);
  const frame = useLoop(picture, studioScript);
  const { accent, radius, exported, copied } = frame.state;
  const chosen = studioAccents[accent % studioAccents.length] as (typeof studioAccents)[number];
  // The chosen accent and radius, scoped to the preview, so only the window follows them.
  const scoped = {
    "--p-ac": chosen.colour,
    "--p-soft": chosen.subtle,
    "--radius-card": `${radius}px`,
    "--radius-control": `${Math.round(radius * 0.6)}px`,
  } as CSSProperties;

  const exportButton = (
    <Button size="sm" data-target="export">
      Export
    </Button>
  );
  return (
    <section
      aria-labelledby="studio-title"
      className="border-border border-t px-4 py-18 md:px-6 md:py-28"
    >
      <div
        data-slot="studio-band"
        className={`${wrap} grid items-center gap-8 overflow-hidden rounded-[1.25rem] border border-border bg-background-sunken px-5 pt-7 pb-5 md:rounded-3xl md:px-10 md:pt-10 md:pb-0 xl:grid-cols-[minmax(0,23.75rem)_minmax(0,1fr)] xl:gap-14 xl:ps-14 xl:pe-0 xl:pt-14`}
      >
        <div className="xl:pb-14">
          <p className={eyebrow}>{studioBand.eyebrow}</p>
          <h2 id="studio-title" className={sectionTitle}>
            {studioBand.title}
          </h2>
          <p className={sectionLead}>{studioBand.lead}</p>
          <div className="mt-7 flex gap-2.5">
            <Button
              size="lg"
              endIcon={<ArrowRightIcon />}
              render={<Link href={homeLinks.studio} />}
            >
              Open Studio
            </Button>
            {seePro ? (
              <Button size="lg" variant="outline" render={<Link href={homeLinks.pricing} />}>
                See Pro
              </Button>
            ) : null}
          </div>
        </div>

        <div
          ref={picture}
          data-slot="studio-window"
          data-playing={frame.playing ? "" : undefined}
          aria-hidden="true"
          inert
          className="@container relative h-[23.25rem] self-end md:h-[29.375rem]"
        >
          <Window
            title="Kolam Studio"
            toolbar={<span className="@max-[37.5rem]:hidden">{exportButton}</span>}
            className="absolute start-0 top-0 h-[32.5rem] w-full @max-[37.5rem]:h-full @min-[37.5rem]:start-6 @min-[37.5rem]:top-6 @min-[37.5rem]:w-[calc(100%-1.5rem)] @max-[37.5rem]:[&>div:first-child]:hidden"
            bodyClassName="grid grid-cols-[13.75rem_minmax(0,1fr)] @max-[37.5rem]:grid-cols-1 @max-[37.5rem]:grid-rows-[auto_1fr]"
          >
            <aside className="flex flex-col gap-5.5 border-border border-e bg-background-sunken px-4 py-5 @max-[37.5rem]:grid @max-[37.5rem]:grid-cols-[auto_1fr] @max-[37.5rem]:gap-x-4.5 @max-[37.5rem]:gap-y-3.5 @max-[37.5rem]:border-e-0 @max-[37.5rem]:border-b @max-[37.5rem]:p-4">
              <div className="flex flex-col gap-1">
                <span className="font-medium text-faint-foreground text-xs">Theme</span>
                <span className="font-semibold text-[0.9375rem] text-foreground">
                  {chosen.name}
                </span>
              </div>
              <div className="flex flex-col gap-2.5">
                <span className="font-medium text-faint-foreground text-xs">Accent</span>
                <span className="flex gap-2">
                  {studioAccents.map((option, index) => (
                    <span
                      key={option.name}
                      data-target={`swatch-${index}`}
                      data-on={index === accent ? "" : undefined}
                      style={{ "--swatch": option.colour } as CSSProperties}
                      className="size-6 rounded-full bg-(--swatch) shadow-[0_0_0_2px_var(--surface)] transition-shadow duration-(--duration-fast) ease-standard data-on:shadow-[0_0_0_2px_var(--surface),0_0_0_3.5px_var(--swatch)]"
                    />
                  ))}
                </span>
              </div>
              <div
                data-slot="studio-radius"
                className="flex flex-col gap-2.5 @max-[37.5rem]:col-span-2"
              >
                <span className="flex justify-between">
                  <span className="font-medium text-faint-foreground text-xs">Radius</span>
                  <span className="font-medium font-mono text-foreground text-xs tabular-nums">
                    {radius}px
                  </span>
                </span>
                <Slider aria-label="Radius" min={0} max={24} value={[radius]} />
              </div>
              <div className="flex flex-col gap-2.5 @max-[37.5rem]:hidden">
                <span className="font-medium text-faint-foreground text-xs">Font</span>
                <Select aria-label="Font" size="sm" value="geist">
                  <SelectItem value="geist">Geist</SelectItem>
                </Select>
              </div>
            </aside>

            <div style={scoped} className="relative flex min-w-0 flex-col">
              <div className="flex h-13 items-center justify-between border-border border-b px-4 @max-[37.5rem]:h-12 @max-[37.5rem]:justify-end">
                <span className="flex gap-1 text-[0.8125rem] @max-[37.5rem]:hidden">
                  <span className="rounded-badge bg-muted px-2.5 py-1 text-foreground">
                    Preview
                  </span>
                  <span className="px-2.5 py-1 text-muted-foreground">Tokens</span>
                </span>
                <span className="@min-[37.5rem]:hidden">{exportButton}</span>
              </div>
              <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,0.7fr)] gap-4 px-4 py-6 @max-[37.5rem]:grid-cols-1 @max-[37.5rem]:py-4">
                <Card
                  padding="sm"
                  className="gap-3 transition-[border-radius] duration-(--duration-fast)"
                >
                  <span className="font-semibold text-foreground text-sm">Invite your team</span>
                  <Input size="sm" readOnly value="asha@acme.co" aria-label="Email" />
                  <span className="flex items-center justify-between">
                    <Badge className="rounded-full bg-(--p-soft) text-(--p-ac)">Editor</Badge>
                    <Button
                      size="sm"
                      className="bg-(--p-ac) text-primary-foreground hover:bg-(--p-ac)"
                    >
                      Send invite
                    </Button>
                  </span>
                </Card>
                <Card padding="sm" className="gap-3 @max-[37.5rem]:hidden">
                  <span className="font-semibold text-foreground text-sm">Revenue</span>
                  <span className="flex h-24 items-end gap-2">
                    {[40, 62, 48, 75, 58, 88, 70].map((height, index) => (
                      <i
                        key={height}
                        style={{ height: `${height}%` }}
                        className={`flex-1 rounded-t-[calc(var(--radius-card)*0.35)] transition-colors duration-(--duration-slow) ${index === 5 ? "bg-(--p-ac)" : "bg-(--p-soft)"}`}
                      />
                    ))}
                  </span>
                </Card>
              </div>
              <div
                data-slot="studio-sheet"
                data-open={exported ? "" : undefined}
                className="home-sheet absolute inset-x-4 top-62 flex flex-col gap-2.5 rounded-xl border border-border bg-popover p-4 shadow-overlay @max-[37.5rem]:top-auto @max-[37.5rem]:bottom-4"
              >
                <span className="font-semibold text-foreground text-sm">Add it to your app</span>
                <span className="flex h-10 items-center gap-2 rounded-control bg-code-surface ps-3 pe-1.5 font-mono text-[0.8125rem] text-code-text @max-[37.5rem]:text-[0.6875rem]">
                  <span className="text-code-comment">$</span>
                  <span className="truncate">{studioBand.command}</span>
                  <span
                    data-target="copy"
                    className="ms-auto inline-flex h-7 shrink-0 items-center gap-1.5 rounded-badge bg-code-text/10 px-2.5 font-sans text-xs"
                  >
                    {copied ? (
                      <span className="flex items-center gap-1.5 text-code-success">
                        <Icon name="check" size="sm" />
                        <span className="@max-[37.5rem]:hidden">Copied</span>
                      </span>
                    ) : (
                      <span className="flex items-center gap-1.5">
                        <Icon name="copy" size="sm" />
                        <span className="@max-[37.5rem]:hidden">Copy</span>
                      </span>
                    )}
                  </span>
                </span>
              </div>
            </div>
          </Window>
          <span data-target="rest" className="absolute end-10 bottom-10 size-px" />
          <Pointer scope={picture} frame={frame} />
        </div>
      </div>
    </section>
  );
}
