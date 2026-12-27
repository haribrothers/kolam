"use client";

import { Motion } from "@kolamui/motion";
import "@kolamui/motion/styles.css";
import type { CSSProperties } from "react";
import { Badge } from "../../src/badge";
import { Button } from "../../src/button";
import { Icon } from "../../src/icon";
import { NavigationMenu } from "../../src/navigation-menu";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "../../src/sheet";
import { type HeroLink, lumen, navigation } from "./sample-data";

export interface Hero01Props {
  /** The headline, and the page's h1. Without it the hero shows its sample content. */
  title?: string;
  /** One or two sentences under the headline. */
  subtitle?: string;
  /** The one primary button. */
  primaryAction?: HeroLink;
  /** A quieter button beside it. */
  secondaryAction?: HeroLink;
  /** Customer names, in a row under the hero. */
  logos?: string[];
  /** A pill over the headline that links to news; hidden when absent. */
  announcement?: { badge?: string; label: string; href: string };
  /** A quiet line under the actions, such as "No card needed"; hidden when absent. */
  note?: string;
  /** Whether it brings its navigation bar. Turn it off on a page with a header of its own. */
  header?: boolean;
  className?: string;
}

/**
 * A centred hero for a landing page: a navigation bar, an announcement, the headline, two actions
 * and a row of customer names, over a kolam dot grid whose line traces once. On its own it shows
 * sample content; give it a `title` and it shows only what you pass.
 */
export function Hero01({ className, header = true, note, ...props }: Hero01Props) {
  const { title, subtitle, primaryAction, secondaryAction, logos, announcement } =
    props.title === undefined ? { ...lumen, ...props, title: lumen.title } : props;
  return (
    <div
      data-slot="hero-01"
      className={`relative isolate overflow-hidden bg-background text-foreground ${className ?? ""}`}
    >
      {header ? <SiteHeader /> : null}
      <section className="relative flex flex-col items-center px-4 pt-12 pb-16 text-center sm:px-6 md:pt-16 md:pb-24">
        <DotGrid />
        {announcement ? (
          <a
            href={announcement.href}
            className="mb-6 inline-flex max-w-full items-center gap-2 rounded-full border border-border bg-surface py-1 ps-1 pe-3 text-foreground text-sm no-underline transition-colors duration-(--duration-fast) ease-standard hover:bg-hover outline-none focus-visible:shadow-focus-ring pointer-coarse:min-h-touch-min"
          >
            {announcement.badge ? <Badge variant="accent">{announcement.badge}</Badge> : null}
            <span className="min-w-0 text-start">{announcement.label}</span>
            <Icon name="arrow-right" size={14} className="shrink-0" />
          </a>
        ) : null}
        <h1 className="display-xl max-w-3xl text-balance max-md:text-[2.5rem]!">{title}</h1>
        {subtitle ? (
          <p className="lead mt-5 max-w-xl text-pretty text-muted-foreground">{subtitle}</p>
        ) : null}
        {primaryAction || secondaryAction ? (
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            {primaryAction ? (
              <Button size="lg" render={<a href={primaryAction.href} />}>
                {primaryAction.label}
              </Button>
            ) : null}
            {secondaryAction ? (
              <Button size="lg" variant="outline" render={<a href={secondaryAction.href} />}>
                {secondaryAction.label}
              </Button>
            ) : null}
          </div>
        ) : null}
        {note ? <p className="mt-5 text-muted-foreground text-sm">{note}</p> : null}
      </section>
      {logos?.length ? (
        <div className="border-border border-t px-4 py-8 sm:px-6">
          <ul
            aria-label="Customers"
            className="mx-auto grid max-w-page grid-cols-3 items-center gap-x-4 gap-y-5 text-center font-semibold text-muted-foreground text-sm sm:flex sm:flex-wrap sm:justify-center sm:gap-x-11 sm:text-base"
          >
            {logos.map((name) => (
              <li key={name}>{name}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

/** The navigation bar. Under 768 px its links move into a sheet behind "Open menu". */
function SiteHeader() {
  const { brand, links, signIn, getStarted } = navigation;
  return (
    <header className="mx-auto flex h-16 max-w-page items-center gap-5 px-4 sm:px-6">
      <a
        href="/"
        className="flex items-center gap-2 rounded-badge font-semibold text-base text-foreground no-underline outline-none focus-visible:shadow-focus-ring pointer-coarse:min-h-touch-min"
      >
        <span aria-hidden="true" className="size-5.5 rounded-badge bg-primary" />
        {brand}
      </a>
      <NavigationMenu items={links} className="max-md:hidden" />
      <div className="ms-auto flex items-center gap-2">
        <Button variant="ghost" className="max-md:hidden" render={<a href={signIn.href} />}>
          {signIn.label}
        </Button>
        <Button variant="secondary" className="max-md:hidden" render={<a href={getStarted.href} />}>
          {getStarted.label}
        </Button>
        <Sheet>
          <SheetTrigger variant="ghost" size="icon" aria-label="Open menu" className="md:hidden">
            <Icon name="menu" />
          </SheetTrigger>
          <SheetContent>
            <SheetHeader>
              <SheetTitle>{brand}</SheetTitle>
            </SheetHeader>
            <SheetBody>
              <nav aria-label="Main">
                <ul className="flex flex-col gap-1">
                  {[...links, signIn, getStarted].map((link) => (
                    <li key={link.label}>
                      <a
                        href={link.href}
                        className="flex min-h-touch-min items-center rounded-control px-2.5 font-medium text-foreground text-sm no-underline transition-colors duration-(--duration-fast) ease-standard hover:bg-hover outline-none focus-visible:shadow-focus-ring"
                      >
                        {link.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            </SheetBody>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}

/**
 * The line's length and time, which Motion also measures. Written here, the line draws the same
 * from the first paint, so it never starts again once the page's scripts have loaded.
 */
const trace = {
  "--k-trace-length": 168.82,
  "--k-trace-duration": "var(--duration-trace)",
} as CSSProperties;

/**
 * The kolam behind the headline: a grid of pulli dots that fades out at its edges, and one line
 * looping between them, traced once when the hero first comes into view and drawn already with
 * reduced motion. It is decoration, hidden from screen readers.
 */
function DotGrid() {
  return (
    <div
      aria-hidden="true"
      data-slot="hero-01-kolam"
      // The gap between dots; the line is sized from it, so it runs between them at every width.
      className="pointer-events-none absolute inset-0 -z-10 overflow-hidden [--pulli:1.25rem] md:[--pulli:2rem]"
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle,var(--input)_1px,transparent_1.5px)] bg-center bg-size-[var(--pulli)_var(--pulli)] mask-[radial-gradient(closest-side,black_35%,transparent)]" />
      <Motion
        preset="trace"
        trigger="in-view"
        amount={0}
        className="absolute top-1/2 left-1/2 size-[calc(var(--pulli)*18)] -translate-1/2 motion-reduce:animate-none!"
      >
        <svg viewBox="0 0 32 32" aria-hidden="true" focusable={false} className="size-full">
          <path
            d="M16 3Q29 3 29 16Q29 29 16 29Q3 29 3 16Q3 3 16 3Q16 16 29 16Q16 16 16 29Q16 16 3 16Q16 16 16 3"
            // In the drawing's units: about 1.5 px, and 1 px on a phone.
            strokeWidth="0.085"
            className="fill-none stroke-accent/20"
            style={trace}
          />
        </svg>
      </Motion>
    </div>
  );
}
