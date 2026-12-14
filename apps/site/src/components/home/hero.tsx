import { Badge } from "@internal/ui/components/badge";
import { Button } from "@internal/ui/components/button";
import { CopyButton } from "@internal/ui/components/copy-button";
import { focusRing } from "@internal/ui/system/control";
import Link from "next/link";
import { homeLinks, installCommand } from "./content";
import { HeroSilk } from "./hero-background";
import { HeroChips } from "./hero-chips";
import { ArrowRightIcon } from "./icons";
import { MotionScope } from "./motion";

/**
 * The hero's ground: a still kolam dot grid. A soft light drifts across it and the dots it passes
 * warm to the accent: the dots are holes in a cover of the page colour, and the light moves under
 * them with a transform. The silk lines drift over it on a canvas. All of it is decorative.
 */
function HeroGround() {
  return (
    <div data-slot="hero-ground" aria-hidden="true" className="absolute inset-0 -z-1">
      <div className="home-hero-grid absolute inset-0">
        <div className="home-hero-light" />
      </div>
      <div className="home-hero-stencil absolute inset-0" />
      <HeroSilk />
    </div>
  );
}

/**
 * The hero: the pill, headline, lead, the two calls to action and the install command, centred
 * over the dot grid and rendered on the server so the headline paints first. On a wide screen four
 * chips float around the copy; they are pictures, so nothing in them takes focus.
 */
export function Hero({ studioPill }: { studioPill: boolean }) {
  return (
    <MotionScope
      as="section"
      aria-labelledby="home-title"
      className="relative isolate overflow-hidden border-border border-b md:min-h-[43.5rem]"
    >
      <HeroGround />

      <div
        className={`relative flex flex-col items-center px-5 pb-16 text-center md:px-6 md:pb-28 ${studioPill ? "pt-12 md:pt-24" : "pt-16 md:pt-[8.5rem]"}`}
      >
        {studioPill ? (
          <Link
            href={homeLinks.studio}
            className={`mb-5 inline-flex h-8 items-center gap-2 rounded-full border border-border bg-background ps-1 pe-3 font-medium text-[0.84375rem] text-foreground transition-colors duration-(--duration-fast) ease-standard hover:border-input-hover pointer-coarse:min-h-touch-min md:mb-7 ${focusRing}`}
          >
            <Badge variant="accent" className="rounded-full">
              New
            </Badge>
            Kolam Studio is here
            <ArrowRightIcon className="size-3.5" />
          </Link>
        ) : null}
        <h1
          id="home-title"
          className="max-w-[15ch] text-balance font-semibold text-[2.75rem] text-foreground leading-[1.02] tracking-[-0.04em] md:text-[4.5rem]"
        >
          The UI kit you copy, theme and own.
        </h1>
        <p className="mt-4 max-w-[46ch] text-[1.0625rem] text-muted-foreground leading-normal md:mt-5.5 md:text-[1.1875rem]">
          Components, blocks and templates for React. One command to add, one file to own.
        </p>
        <div className="mt-7 grid w-full grid-cols-2 gap-2.5 md:mt-8 md:flex md:w-auto md:justify-center">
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
          className="mt-4 flex h-11 w-full items-center gap-3 rounded-control border border-border bg-background ps-3.5 pe-1.5 text-start md:mt-5 md:h-10 md:w-auto"
        >
          <code className="code flex-1 whitespace-nowrap text-[0.8125rem] text-foreground">
            <span aria-hidden="true" className="me-2.5 select-none text-faint-foreground">
              $
            </span>
            {installCommand}
          </code>
          <CopyButton
            value={installCommand}
            label="Copy"
            variant="inline"
            size="sm"
            className="bg-background-sunken"
          />
        </div>
      </div>

      <HeroChips />
    </MotionScope>
  );
}
