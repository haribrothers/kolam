"use client";

import { Button } from "@internal/ui/components/button";
import { SegmentedControl } from "@internal/ui/components/segmented-control";
import Link from "next/link";
import { useState } from "react";
import { homeLinks, type StudioThemeId, studioThemes, swatchTokens } from "./content";
import { ArrowRightIcon } from "./icons";
import { DashboardSketch, ListSketch, MockWindow, WeekGrid } from "./thumbnails";

/**
 * Colours inside a sample theme follow a theme switch with a cross-fade over the base duration;
 * with reduced motion they swap at once.
 */
const crossFade =
  "motion-safe:[&_*]:transition-[background-color,border-color,color,fill,stroke] motion-safe:[&_*]:duration-(--duration-base) motion-safe:[&_*]:ease-standard";

/**
 * The dark Studio band: one theme switch restyles the swatches and three mock screens. The
 * selected theme applies only inside the band; the rest of the page keeps the site theme.
 */
export function StudioBand({ seePro }: { seePro: boolean }) {
  const [theme, setTheme] = useState<StudioThemeId>("kolam");
  const themed = { "data-studio-theme": theme, "data-mode": "light" } as const;

  return (
    <section aria-labelledby="studio-title" className="px-5 md:px-6">
      <div
        data-slot="studio-band"
        data-mode="dark"
        className="mx-auto grid max-w-page gap-8 overflow-hidden rounded-xl border border-border bg-surface p-5 text-foreground md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:items-center md:gap-x-10 md:gap-y-5 md:p-12"
      >
        <div className="flex flex-col items-start gap-5 md:col-start-1 md:row-start-1">
          <p className="code-sm text-accent-text">Kolam Studio</p>
          <h2
            id="studio-title"
            className="font-semibold text-[2rem] leading-[1.1] tracking-[-0.02em] md:text-[2.5rem]"
          >
            Design your theme.
            <br />
            Export it anywhere.
          </h2>
          <p className="lead text-muted-foreground">Change it once. Every screen follows.</p>
          <SegmentedControl
            aria-label="Theme"
            value={theme}
            onValueChange={(value) => setTheme(value as StudioThemeId)}
            options={studioThemes.map((option) => ({
              value: option.id,
              label: (
                <>
                  <span
                    aria-hidden="true"
                    data-studio-theme={option.id}
                    data-mode="light"
                    className="size-2 rounded-full bg-accent"
                  />
                  {option.label}
                </>
              ),
            }))}
          />
        </div>

        <div
          data-slot="studio-windows"
          aria-hidden="true"
          {...themed}
          className={`relative h-72 sm:h-80 md:col-start-2 md:row-span-3 md:row-start-1 md:h-96 ${crossFade}`}
        >
          <MockWindow className="absolute start-0 top-0 h-56 w-[88%] md:w-[78%]">
            <DashboardSketch />
          </MockWindow>
          <MockWindow className="absolute end-0 top-24 h-44 w-[66%] md:top-28 md:w-[55%]">
            <ListSketch />
          </MockWindow>
          <MockWindow className="absolute start-[12%] bottom-0 h-36 w-[48%] max-md:hidden">
            <WeekGrid />
          </MockWindow>
        </div>
        <ul
          aria-label={`${studioThemes.find((t) => t.id === theme)?.label} colours`}
          {...themed}
          className={`grid w-full grid-cols-4 gap-2 md:col-start-1 md:row-start-2 ${crossFade}`}
        >
          {swatchTokens.map((swatch) => (
            <li
              key={swatch.token}
              data-swatch={swatch.token}
              style={{ backgroundColor: `var(--${swatch.token})` }}
              className="h-11 rounded-lg border border-border"
            >
              <span className="sr-only">{swatch.label}</span>
            </li>
          ))}
        </ul>
        <div className="flex w-full gap-3 max-md:grid max-md:grid-cols-2 md:col-start-1 md:row-start-3">
          <Button size="lg" endIcon={<ArrowRightIcon />} render={<Link href={homeLinks.studio} />}>
            Open Studio
          </Button>
          {seePro ? (
            <Button size="lg" variant="outline" render={<Link href={homeLinks.pricing} />}>
              See Pro
            </Button>
          ) : null}
        </div>
      </div>
    </section>
  );
}
