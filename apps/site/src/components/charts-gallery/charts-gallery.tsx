"use client";

import type { BuiltOnLibrary } from "@internal/registry-build/libraries";
import { Badge } from "@internal/ui/components/badge";
import { Icon } from "@internal/ui/components/icon";
import { SegmentedControl } from "@internal/ui/components/segmented-control";
import { focusRing } from "@internal/ui/system/control";
import Link from "next/link";
import { type CSSProperties, createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  type ChartSection,
  chartExampleNames,
  type FillStyle,
  fillStorageKey,
  installCommand,
} from "@/lib/chart-gallery";
import { loadMainCode } from "@/lib/gallery-code";
import {
  LazyPreview,
  type PlaceholderHeights,
  placeholderHeight,
  placeholderSizes,
} from "../data-galleries/lazy-preview";
import { BuiltOnNote } from "../site-pages/built-on";
import { CopyCode, CopyCommand } from "../site-pages/copy-command";
import { chartExamples } from "./chart-examples";

export interface ChartsGalleryProps {
  sections: readonly ChartSection[];
  /**
   * Each example's title (its registry item title) and the third-party libraries it installs, by
   * name. Its code loads when it is first copied.
   */
  examples: Readonly<Record<string, { title: string; libraries: readonly BuiltOnLibrary[] }>>;
}

/**
 * How many cards, from the top, the page is served with their chart as a static preview: the Area
 * section it opens on. The rest hold a placeholder until they near the window, which keeps the
 * page light.
 */
const serverRendered = 5;

/** Each example's title by name, for the placeholders. */
const Titles = createContext<Readonly<Record<string, string>>>({});

/**
 * Each card's own height in px below 640 px wide, from 640 px and from 1280 px (where cards widen
 * and some lay out their legend beside the chart), so its placeholder takes the same space and
 * nothing moves when the chart arrives. Cards sharing a row stretch to the tallest.
 */
const chartPlaceholderHeights: Readonly<Record<string, PlaceholderHeights>> = {
  "chart-area-interactive": [464, 382, 382],
  "chart-area-default": [376, 376, 376],
  "chart-area-stacked": [428, 428, 408],
  "chart-area-gradient": [396, 396, 396],
  "chart-area-step": [396, 396, 396],
  "chart-bar-default": [392, 392, 392],
  "chart-bar-stacked": [408, 408, 408],
  "chart-bar-horizontal": [376, 376, 376],
  "chart-bar-multiple": [428, 428, 408],
  "chart-bar-label": [412, 412, 412],
  "chart-bar-negative": [412, 412, 412],
  "chart-line-interactive": [457, 387, 367],
  "chart-line-default": [376, 376, 376],
  "chart-line-multiple": [408, 408, 408],
  "chart-line-step": [376, 396, 376],
  "chart-line-dots": [396, 396, 396],
  "chart-donut-default": [420, 420, 420],
  "chart-donut-label": [376, 396, 376],
  "chart-donut-total": [420, 440, 420],
  "chart-donut-legend": [500, 500, 348],
  "chart-pie-default": [420, 440, 420],
  "chart-donut-active": [440, 440, 440],
  "chart-radar-default": [460, 460, 460],
  "chart-radar-multiple": [460, 460, 440],
  "chart-radar-grid": [504, 504, 504],
  "chart-radial-progress": [344, 344, 344],
  "chart-radial-stacked": [344, 344, 344],
  "chart-radial-multiple": [468, 468, 364],
  "chart-stat-sparkline": [236, 236, 236],
  "chart-bar-list": [390, 390, 390],
  "chart-stat-progress": [208, 228, 208],
};

/** What stands in for a chart card before its block loads: its title over the chart's space. */
function ChartPlaceholder({ name }: { name: string }) {
  const title = useContext(Titles)[name] ?? name;
  return (
    <div
      data-slot="preview-placeholder"
      style={placeholderSizes(chartPlaceholderHeights[name] ?? [400, 400, 400])}
      className={`flex flex-col gap-4 p-5 ${placeholderHeight}`}
    >
      <h3 className="font-semibold text-foreground leading-tight">{title}</h3>
      <div aria-hidden="true" className="flex-1 rounded-control bg-muted" />
    </div>
  );
}

/** "All" sits before the first section: it is marked until a section reaches the bar. */
const allId = "all";

/**
 * The marked chip: the last section whose top has passed under the sticky bar, or "All" above
 * the first one.
 */
function useSectionInView(ids: readonly string[]): string {
  const [current, setCurrent] = useState(allId);
  useEffect(() => {
    const read = () => {
      // The sticky header (64 px) and the chip bar sit over the top of the page.
      const line = 160;
      let found = allId;
      for (const id of ids) {
        const top = document.getElementById(id)?.getBoundingClientRect().top;
        if (top !== undefined && top <= line) found = id;
      }
      setCurrent(found);
    };
    read();
    window.addEventListener("scroll", read, { passive: true });
    window.addEventListener("resize", read);
    return () => {
      window.removeEventListener("scroll", read);
      window.removeEventListener("resize", read);
    };
  }, [ids]);
  return current;
}

/** The page-wide fill style, kept for the visit. */
function useFillStyle(): [FillStyle, (next: FillStyle) => void] {
  const [fill, setFill] = useState<FillStyle>("gradient");
  useEffect(() => {
    if (sessionStorage.getItem(fillStorageKey) === "solid") setFill("solid");
  }, []);
  return [
    fill,
    (next) => {
      setFill(next);
      sessionStorage.setItem(fillStorageKey, next);
    },
  ];
}

const chipClass = `inline-flex h-8 shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full border border-border bg-surface px-3 text-foreground text-sm transition-colors duration-(--duration-fast) ease-standard hover:bg-muted aria-[current=true]:border-primary aria-[current=true]:bg-primary aria-[current=true]:text-primary-foreground pointer-coarse:h-11 ${focusRing}`;

/**
 * The Charts gallery: a sticky bar of chart-type chips (the section in view marked) with the
 * page-wide Gradient | Solid fill switch, then each section's cards. Every card is the example
 * block itself, with its install command and a button that copies its code.
 */
export function ChartsGallery({ sections, examples }: ChartsGalleryProps) {
  const [ids] = useState(() => sections.map((section) => section.id));
  const current = useSectionInView(ids);
  const [fill, setFill] = useFillStyle();
  const titles = useMemo(
    () => Object.fromEntries(Object.entries(examples).map(([name, { title }]) => [name, title])),
    [examples],
  );
  const served = useMemo(() => new Set(chartExampleNames.slice(0, serverRendered)), []);
  return (
    <Titles value={titles}>
      <div
        data-slot="charts-gallery"
        data-chart-fill-style={fill}
        style={{ "--chart-fill-style": fill } as CSSProperties}
        className="flex flex-col gap-12"
      >
        <div
          id={allId}
          className="-mx-4 sticky top-16 z-10 flex scroll-mt-16 items-center gap-4 border-border border-b bg-background px-4 py-3 lg:mx-0 lg:px-0"
        >
          <nav aria-label="Chart types" className="-my-1 min-w-0 flex-1 overflow-x-auto py-1">
            <ul className="flex gap-2">
              <li>
                <a href={`#${allId}`} aria-current={current === allId} className={chipClass}>
                  All <span className="text-xs opacity-70">{chartExampleNames.length}</span>
                </a>
              </li>
              {sections.map((section) => (
                <li key={section.id}>
                  <a
                    href={`#${section.id}`}
                    aria-current={current === section.id}
                    className={chipClass}
                  >
                    {section.title}
                    <span className="text-xs opacity-70">{section.examples.length}</span>
                    {section.newType ? (
                      <Badge variant="accent" size="sm">
                        New
                      </Badge>
                    ) : null}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="hidden shrink-0 items-center gap-2.5 sm:flex">
            <span aria-hidden="true" className="text-muted-foreground text-sm">
              Fill
            </span>
            <SegmentedControl
              aria-label="Fill style"
              size="sm"
              value={fill}
              onValueChange={(value) => setFill(value === "solid" ? "solid" : "gradient")}
              options={[
                { value: "gradient", label: "Gradient" },
                { value: "solid", label: "Solid" },
              ]}
            />
          </div>
        </div>

        {sections.map((section) => (
          <section
            key={section.id}
            id={section.id}
            aria-labelledby={`${section.id}-heading`}
            className="flex scroll-mt-36 flex-col gap-5"
          >
            <div className="flex items-baseline justify-between gap-6">
              <div className="flex flex-col gap-1">
                <h2
                  id={`${section.id}-heading`}
                  className="flex flex-wrap items-center gap-2.5 font-semibold text-2xl text-foreground tracking-tight"
                >
                  {section.title}
                  <Badge variant="outline">
                    {section.examples.length}
                    <span className="sr-only"> examples</span>
                  </Badge>
                  {section.newType ? <Badge variant="accent">New type</Badge> : null}
                </h2>
                <p className="text-muted-foreground text-sm">{section.description}</p>
              </div>
              <Link
                href={section.docs.href}
                className={`hidden shrink-0 items-center gap-1 rounded-badge text-muted-foreground text-sm hover:text-foreground sm:inline-flex ${focusRing}`}
              >
                {section.docs.label}
                <Icon name="chevron-right" size="sm" />
              </Link>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {section.examples.map((example) => (
                <ExampleCard
                  key={example.name}
                  name={example.name}
                  wide={example.wide ?? false}
                  title={examples[example.name]?.title ?? example.name}
                  libraries={examples[example.name]?.libraries ?? []}
                  serverRendered={served.has(example.name)}
                />
              ))}
            </div>
          </section>
        ))}
      </div>
    </Titles>
  );
}

/**
 * One example: the block itself, then the libraries it is built on, its install command and the
 * copy code button. The block loads as the card nears the window (`serverRendered` cards are
 * served with it as a static preview); its code loads when it is first copied.
 */
function ExampleCard({
  name,
  wide,
  title,
  libraries,
  serverRendered,
}: {
  name: string;
  wide: boolean;
  title: string;
  libraries: readonly BuiltOnLibrary[];
  serverRendered: boolean;
}) {
  const load = chartExamples[name];
  const code = useMemo(() => () => loadMainCode(name), [name]);
  return (
    <article
      id={name}
      aria-label={title}
      data-slot="chart-example"
      className={`flex min-w-0 scroll-mt-36 flex-col rounded-card border border-border bg-surface ${
        wide ? "sm:col-span-2" : ""
      }`}
    >
      {load ? (
        <LazyPreview
          name={name}
          load={load}
          serverRendered={serverRendered}
          placeholder={ChartPlaceholder}
          className="flex-1 rounded-none border-0 bg-transparent shadow-none"
          frameClassName="flex min-w-0 flex-1 flex-col"
        />
      ) : null}
      <div className="flex flex-col gap-2 border-border border-t px-3 py-2.5">
        <BuiltOnNote libraries={libraries} />
        <div className="flex items-center gap-2">
          <CopyCommand command={installCommand(name)} className="flex-1" />
          <CopyCode code={code} label={wide} />
        </div>
      </div>
    </article>
  );
}
