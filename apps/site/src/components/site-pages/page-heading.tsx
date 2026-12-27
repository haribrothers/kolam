import type { ReactNode } from "react";

/** A page's title and lead, with its actions at the end of the row on a wide screen. */
export function PageHeading({
  title,
  lead,
  actions,
  breadcrumb,
  badge,
}: {
  title: string;
  lead?: ReactNode;
  actions?: ReactNode;
  /** The path to the page, over its title. */
  breadcrumb?: ReactNode;
  /** A badge beside the title. */
  badge?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between md:gap-10">
      <div className="flex min-w-0 flex-col gap-3">
        {breadcrumb}
        {badge ? (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <PageTitle>{title}</PageTitle>
            {badge}
          </div>
        ) : (
          <PageTitle>{title}</PageTitle>
        )}
        {lead ? (
          <p className="max-w-3xl text-lg text-muted-foreground leading-relaxed">{lead}</p>
        ) : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  );
}

function PageTitle({ children }: { children: string }) {
  return (
    <h1 className="font-semibold text-3xl text-foreground tracking-tight sm:text-4xl">
      {children}
    </h1>
  );
}

/** A command inside running text. */
export function InlineCode({ children }: { children: ReactNode }) {
  return <code className="font-mono text-[0.875em] text-foreground">{children}</code>;
}

/** What a link that leaves the tab adds to its name for screen readers. */
export function NewTabNote() {
  return <span className="sr-only"> (opens in a new tab)</span>;
}
