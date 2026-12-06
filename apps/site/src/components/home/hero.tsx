import { Badge } from "@internal/ui/components/badge";
import { Button } from "@internal/ui/components/button";
import { CopyButton } from "@internal/ui/components/copy-button";
import { focusRing } from "@internal/ui/system/control";
import Link from "next/link";
import { homeLinks, installCommand } from "./content";
import { HeroCanvas } from "./hero-canvas";
import { ArrowRightIcon } from "./icons";

/**
 * The hero: headline, lead, the two calls to action and the install command, all rendered on the
 * server so the headline paints first, then the kolam drawing.
 */
export function Hero({ studioPill }: { studioPill: boolean }) {
  return (
    <section
      aria-labelledby="home-title"
      className="bg-[radial-gradient(var(--border)_1px,transparent_1px)] bg-size-[24px_24px] px-5 pt-12 md:px-6 md:pt-18"
    >
      <div className="mx-auto flex max-w-page flex-col items-start md:items-center">
        {studioPill ? (
          <Link
            href={homeLinks.studio}
            className={`mb-4 inline-flex items-center gap-2 rounded-full border border-border bg-background py-1 ps-1 pe-3 text-muted-foreground text-sm transition-colors duration-(--duration-fast) ease-standard hover:text-foreground pointer-coarse:min-h-touch-min ${focusRing}`}
          >
            <Badge variant="accent">New</Badge>
            Kolam Studio is here
          </Link>
        ) : null}
        <h1
          id="home-title"
          className="max-w-4xl font-semibold text-[2.75rem] text-foreground leading-[1.05] tracking-[-0.03em] md:text-center md:text-6xl md:leading-[1.04] md:tracking-[-0.035em]"
        >
          {/* Fixed line breaks, so the headline keeps its lines while the web font loads. */}
          The UI kit you <br className="md:hidden" />
          copy, theme <br className="max-lg:hidden" />
          and <br className="md:hidden" />
          <span className="relative inline-block">
            own.
            <svg
              aria-hidden="true"
              viewBox="0 0 40 8"
              focusable={false}
              className="absolute start-[0.08em] -bottom-[0.18em] h-[0.16em] w-[0.6em] fill-none stroke-accent"
            >
              <path d="M2 6 Q20 0 38 4" strokeWidth="3" strokeLinecap="round" />
            </svg>
          </span>
        </h1>
        <p className="lead mt-5 max-w-2xl text-muted-foreground md:text-center">
          Components, blocks and templates for React. One command to add, one file to own.
        </p>
        <div className="mt-7 grid w-full grid-cols-2 gap-3 md:flex md:w-auto md:justify-center">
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
          className="mt-5 flex w-full items-center gap-3 rounded-card border border-border bg-background py-1.5 ps-4 pe-1.5 shadow-overlay md:w-auto"
        >
          <code className="code flex-1 whitespace-nowrap text-foreground md:text-sm">
            <span aria-hidden="true" className="me-2 select-none text-faint-foreground">
              $
            </span>
            {installCommand}
          </code>
          <CopyButton value={installCommand} label="Copy" variant="inline" className="bg-muted" />
        </div>
      </div>
      <HeroCanvas />
    </section>
  );
}
