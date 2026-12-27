import { Button } from "../../src/button";
import { type CtaLink, lumen } from "./sample-data";

export interface Cta01Props {
  /** The one thing to say. Without it the band shows its sample content. */
  title?: string;
  /** A quieter line under the title. */
  subtitle?: string;
  /** The button that stands out. */
  primaryAction?: CtaLink;
  /** A quieter button beside it. */
  secondaryAction?: CtaLink;
  className?: string;
}

/**
 * A dark band that closes a page with one next step, over a kolam drawn on its dots. It is dark in
 * light and dark mode alike. Under 768 px the text and buttons stack and the drawing goes. On its
 * own it shows sample content; give it a `title` and it shows only what you pass.
 */
export function Cta01({ className, ...props }: Cta01Props) {
  const { title, subtitle, primaryAction, secondaryAction } =
    props.title === undefined ? { ...lumen, ...props, title: lumen.title } : props;
  return (
    <section
      data-slot="cta-01"
      className={`bg-background px-4 py-12 sm:px-6 lg:py-16 ${className ?? ""}`}
    >
      <div
        data-mode="dark"
        data-slot="cta-01-band"
        className="relative isolate mx-auto flex max-w-page flex-col gap-6 overflow-hidden rounded-xl border border-border bg-surface px-6 py-8 text-foreground md:flex-row md:items-center md:justify-between md:gap-10 md:px-10 md:py-12"
      >
        <LineArt />
        <div className="min-w-0">
          <h2 className="h2 text-balance">{title}</h2>
          {subtitle ? <p className="mt-2 text-base text-muted-foreground">{subtitle}</p> : null}
        </div>
        {primaryAction || secondaryAction ? (
          <div className="flex shrink-0 flex-wrap gap-3 max-sm:flex-col">
            {primaryAction ? (
              <Button
                size="lg"
                // The accent colours, so this is the one button of its kind on the page.
                className="[--primary-foreground:var(--accent-foreground)] [--primary-hover:var(--accent-hover)] [--primary:var(--accent)]"
                render={<a href={primaryAction.href} />}
              >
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
      </div>
    </section>
  );
}

/** A kolam on its pulli dots, behind the buttons. Decoration, hidden from screen readers. */
function LineArt() {
  return (
    <div
      aria-hidden="true"
      data-slot="cta-01-kolam"
      // The gap between dots; the line is sized from it, so it runs between them.
      className="pointer-events-none absolute inset-y-0 end-0 -z-10 w-96 overflow-hidden [--pulli:1.25rem] max-md:hidden"
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle,var(--input)_1px,transparent_1.5px)] bg-center bg-size-[var(--pulli)_var(--pulli)]" />
      <svg
        viewBox="0 0 32 32"
        aria-hidden="true"
        focusable={false}
        className="absolute top-1/2 left-1/2 size-[calc(var(--pulli)*13)] -translate-1/2"
      >
        <path
          d="M16 3Q29 3 29 16Q29 29 16 29Q3 29 3 16Q3 3 16 3Q16 16 29 16Q16 16 16 29Q16 16 3 16Q16 16 16 3"
          strokeWidth="0.15"
          className="fill-none stroke-accent/60"
        />
      </svg>
    </div>
  );
}
