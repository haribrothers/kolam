import type { ReactNode } from "react";

/** A page's title and lead, with its actions at the end of the row on a wide screen. */
export function PageHeading({
  title,
  lead,
  actions,
}: {
  title: string;
  lead: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between md:gap-10">
      <div className="flex min-w-0 flex-col gap-3">
        <h1 className="font-semibold text-3xl text-foreground tracking-tight sm:text-4xl">
          {title}
        </h1>
        <p className="max-w-3xl text-lg text-muted-foreground leading-relaxed">{lead}</p>
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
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
