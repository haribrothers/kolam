import { Badge } from "@internal/ui/components/badge";
import { Button } from "@internal/ui/components/button";
import { CopyButton } from "@internal/ui/components/copy-button";
import { focusRing } from "@internal/ui/system/control";
import Link from "next/link";
import { homeLinks, installCommand } from "./content";
import { HeroCanvas } from "./hero-canvas";
import { ArrowRightIcon } from "./icons";
import { MotionScope } from "./motion";

// The faint line that wanders behind the hero: down each side on a wide screen, two short
// strokes in the corners on a phone.
const ribbons = {
  wide: {
    viewBox: "0 0 1440 980",
    d: "M1400 40 C1320 200 1200 230 1150 340 C1100 460 1210 560 1300 530 C1390 500 1370 400 1300 400 C1200 400 1180 560 1160 680 C1140 820 1300 900 1420 960 M40 960 C140 880 260 860 280 740 C300 620 180 560 120 600 C60 640 80 740 160 740 C260 740 290 600 260 480 C230 360 120 300 60 180",
  },
  phone: {
    viewBox: "0 0 390 900",
    d: "M380 20 C330 120 300 140 320 220 C340 300 390 280 380 240 C370 200 330 230 340 320 M10 880 C60 820 40 760 20 720",
  },
} as const;

function Ribbon({ size, className }: { size: keyof typeof ribbons; className: string }) {
  return (
    <svg
      aria-hidden="true"
      focusable={false}
      viewBox={ribbons[size].viewBox}
      preserveAspectRatio="none"
      className={`pointer-events-none absolute inset-0 size-full fill-none stroke-accent/40 ${className}`}
    >
      <path
        data-slot="hero-ribbon"
        className="home-ribbon"
        pathLength={1}
        strokeWidth="1.6"
        strokeLinecap="round"
        d={ribbons[size].d}
      />
    </svg>
  );
}

/**
 * The hero: headline, lead, the two calls to action and the install command, all rendered on the
 * server so the headline paints first, then the kolam drawing.
 */
export function Hero({ studioPill }: { studioPill: boolean }) {
  return (
    <MotionScope as="section" aria-labelledby="home-title" className="relative overflow-hidden">
      <div aria-hidden="true" className="home-hero-dots absolute inset-0" />
      <Ribbon size="wide" className="max-md:hidden" />
      <Ribbon size="phone" className="md:hidden" />

      <div className="relative flex flex-col items-start gap-5 px-5 pt-11 pb-12 md:items-center md:gap-6 md:px-6 md:pt-18 md:text-center">
        {studioPill ? (
          <Link
            href={homeLinks.studio}
            className={`inline-flex items-center gap-2 rounded-full border border-border bg-background py-1 ps-1 pe-3 text-muted-foreground text-xs transition-colors duration-(--duration-fast) ease-standard hover:text-foreground pointer-coarse:min-h-touch-min md:text-[0.8125rem] ${focusRing}`}
          >
            <Badge variant="accent" className="rounded-full">
              New
            </Badge>
            Kolam Studio is here
          </Link>
        ) : null}
        <h1
          id="home-title"
          className="max-w-4xl font-semibold text-4xl text-foreground leading-[1.1] tracking-[-0.025em] md:text-6xl md:leading-[1.04] md:tracking-[-0.035em]"
        >
          {/* A fixed line break on a wide screen, so the headline keeps its two lines while the
              web font loads. */}
          The UI kit you copy, theme <br className="max-lg:hidden" />
          and{" "}
          <span className="relative whitespace-nowrap">
            own.
            <svg
              aria-hidden="true"
              focusable={false}
              viewBox="0 0 120 16"
              preserveAspectRatio="none"
              className="absolute inset-x-0 -bottom-2 h-2.5 w-full overflow-visible fill-none stroke-accent md:-bottom-2.5 md:h-3.5"
            >
              <path
                data-slot="hero-underline"
                className="home-underline"
                pathLength={1}
                d="M2 10 Q20 2 38 9 Q50 14 60 8 Q70 2 82 9 Q100 16 118 6"
                strokeWidth="3"
                strokeLinecap="round"
              />
            </svg>
          </span>
        </h1>
        <p className="lead max-w-2xl text-muted-foreground">
          Components, blocks and templates for React. One command to add, one file to own.
        </p>
        <div className="grid w-full grid-cols-2 gap-2.5 md:flex md:w-auto md:justify-center md:gap-3">
          <Button
            size="lg"
            endIcon={<ArrowRightIcon />}
            render={<Link href={homeLinks.installation} />}
          >
            Get started
          </Button>
          <Button size="lg" variant="outline" render={<Link href={homeLinks.components} />}>
            <span className="max-md:hidden">Browse components</span>
            <span className="md:hidden">Components</span>
          </Button>
        </div>
        <div
          data-slot="install-command"
          className="flex h-12 w-full items-center gap-3 rounded-card border border-border bg-background ps-4 pe-1.5 text-start shadow-overlay md:w-auto"
        >
          <code className="code flex-1 whitespace-nowrap text-foreground md:text-[0.9375rem]">
            <span aria-hidden="true" className="me-3 select-none text-faint-foreground">
              $
            </span>
            {installCommand}
          </code>
          <CopyButton value={installCommand} label="Copy" variant="inline" className="bg-muted" />
        </div>
        <HeroCanvas />
      </div>
    </MotionScope>
  );
}
