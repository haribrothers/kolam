"use client";

import { Button } from "@internal/ui/components/button";
import { SegmentedControl } from "@internal/ui/components/segmented-control";
import Link from "next/link";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { floating, homeLinks, type StudioThemeId, studioThemes, swatchTokens } from "./content";
import { ArrowRightIcon } from "./icons";
import { durationToken, MotionScope, useMotionAllowed, useOnScreen } from "./motion";
import { DashboardSketch, ListSketch, MockWindow, WeekSketch } from "./thumbnails";

/**
 * Colours inside a sample theme follow a theme change with a cross-fade a little under half a
 * loop cycle long; with reduced motion they swap at once.
 */
const crossFade =
  "motion-safe:[&_*]:transition-[background-color,border-color,color,fill,stroke,box-shadow] motion-safe:[&_*]:duration-[calc(var(--duration-loop)*0.45)] motion-safe:[&_*]:ease-in-out";

/** The theme switch drawn as a row of pills on the dark band. */
const pills =
  "gap-1.5 rounded-full p-1 [&_[data-slot=segmented-control-indicator]]:top-1 [&_[data-slot=segmented-control-indicator]]:bottom-1 [&_[data-slot=segmented-control-indicator]]:rounded-full [&_[data-slot=segmented-control-indicator]]:bg-primary [&_[role=radio]]:gap-2 [&_[role=radio]]:rounded-full [&_[role=radio][aria-checked=true]]:text-primary-foreground";

/**
 * The dark Studio band: one theme restyles the swatches and the mock screens. Left alone, with
 * motion allowed and the band on screen, it steps through the themes, each held for two and a
 * half loop cycles; picking a theme stops that and keeps the choice. The theme applies only
 * inside the band; the rest of the page keeps the site theme.
 */
export function StudioBand({ seePro }: { seePro: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [theme, setTheme] = useState<StudioThemeId>("kolam");
  const [cycling, setCycling] = useState(true);
  const onScreen = useOnScreen(ref);
  const motionAllowed = useMotionAllowed();
  const playing = cycling && onScreen === true && motionAllowed;
  const themed = { "data-studio-theme": theme, "data-mode": "light" } as const;

  useEffect(() => {
    if (!playing) return;
    const hold = durationToken("--duration-loop", 1600) * 2.5;
    const timer = setTimeout(() => {
      const next = (studioThemes.findIndex((option) => option.id === theme) + 1) % 3;
      setTheme(studioThemes[next]?.id ?? "kolam");
    }, hold);
    return () => clearTimeout(timer);
  }, [playing, theme]);

  return (
    <section aria-labelledby="studio-title" className="px-5 pb-14 md:px-6 md:pb-22">
      <MotionScope
        data-slot="studio-band"
        data-mode="dark"
        data-cycling={playing ? "" : undefined}
        className="mx-auto flex max-w-page flex-col gap-4.5 overflow-hidden rounded-3xl bg-surface px-5 py-6 text-foreground md:grid md:grid-cols-[minmax(0,26.25rem)_minmax(0,1fr)] md:items-center md:gap-12 md:p-12"
      >
        {/* One column on a wide screen; on a phone its parts flow with the windows between them. */}
        <div className="max-md:contents md:flex md:flex-col md:gap-5">
          <div ref={ref} className="flex flex-col items-start gap-2.5 md:gap-5">
            <p className="font-mono text-accent-text text-xs md:text-[0.8125rem]">Kolam Studio</p>
            <h2
              id="studio-title"
              className="font-semibold text-[1.75rem] leading-[1.2] tracking-[-0.02em] md:text-[2.75rem] md:leading-[1.05] md:tracking-[-0.03em]"
            >
              Design your theme. Export it anywhere.
            </h2>
            <p className="lead text-muted-foreground">Change it once. Every screen follows.</p>
            <SegmentedControl
              aria-label="Theme"
              className={`max-md:mt-2 ${pills}`}
              value={theme}
              onValueChange={(value) => {
                setCycling(false);
                setTheme(value as StudioThemeId);
              }}
              options={studioThemes.map((option) => ({
                value: option.id,
                label: (
                  <>
                    <span
                      aria-hidden="true"
                      data-studio-theme={option.id}
                      data-mode="light"
                      className="size-2.5 rounded-full bg-accent"
                    />
                    {option.label}
                  </>
                ),
              }))}
            />
          </div>

          <ul
            aria-label={`${studioThemes.find((option) => option.id === theme)?.label} colours`}
            {...themed}
            className={`grid w-full grid-cols-4 gap-1.5 max-md:order-2 md:gap-2 ${crossFade}`}
          >
            {swatchTokens.map((swatch) => (
              <li
                key={swatch.token}
                data-swatch={swatch.token}
                style={{ backgroundColor: `var(--${swatch.token})` }}
                className="h-9 rounded-md md:h-11 md:rounded-lg"
              >
                <span className="sr-only">{swatch.label}</span>
              </li>
            ))}
          </ul>

          <div className="grid w-full grid-cols-2 gap-2.5 max-md:order-3 md:flex md:gap-3">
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
          data-slot="studio-windows"
          aria-hidden="true"
          {...themed}
          className={`relative h-[15.625rem] max-md:order-1 md:h-[26.25rem] ${crossFade}`}
        >
          <div
            style={floating(12) as CSSProperties}
            className="home-bob absolute start-0 top-0 w-[88%] md:w-[78%]"
          >
            <MockWindow className="h-45 md:h-70">
              <DashboardSketch />
            </MockWindow>
          </div>
          <div
            style={floating(10, 4) as CSSProperties}
            className="home-bob absolute end-0 top-30 w-[64%] md:top-[9.375rem] md:w-[52%]"
          >
            <MockWindow className="h-[7.875rem] md:h-45">
              <ListSketch />
            </MockWindow>
          </div>
          <div
            style={floating(11, 7) as CSSProperties}
            className="home-bob absolute start-[12%] bottom-0 w-[46%] max-md:hidden"
          >
            <MockWindow className="h-35">
              <WeekSketch />
            </MockWindow>
          </div>
        </div>
      </MotionScope>
    </section>
  );
}
