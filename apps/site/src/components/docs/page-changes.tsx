"use client";

import { kolamPatterns, kolamViewBox } from "@internal/ui/system/kolam";
import { type AnimationEvent, useState } from "react";
import { CodeBlock } from "./code-block";

/** The layout round the pages, with the wipe set up in `app/page-wipe.tsx` as the docs show. */
const layoutCode = `// app/(pages)/layout.tsx
import { PageWipe } from "../page-wipe"

export default function Layout({
  children,
}) {
  return <PageWipe>{children}</PageWipe>
}`;

type Page = "projects" | "settings";

const pageTitles: Record<Page, string> = { projects: "Projects", settings: "Settings" };

/** A placeholder line of text. */
function Line({ className }: { className: string }) {
  return <span className={`block h-1.5 shrink-0 rounded-xs ${className}`} />;
}

/** One page of the made-up app: its menu, with the page marked, and the page itself. */
function MiniPage({ page }: { page: Page }) {
  return (
    <span className="flex size-full bg-background text-start">
      <span className="flex w-24 shrink-0 flex-col gap-3 border-border border-e px-3.5 py-4 @max-2xs:hidden">
        <span className="size-4 rounded-xs bg-foreground" />
        {(["projects", "themes", "settings"] as const).map((item) => (
          <span
            key={item}
            className={
              item === page
                ? "font-semibold text-foreground text-xs"
                : "text-muted-foreground text-xs"
            }
          >
            {item === "themes" ? "Themes" : pageTitles[item]}
          </span>
        ))}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-3 px-5 py-4">
        <span className="font-semibold text-base text-foreground">{pageTitles[page]}</span>
        {page === "projects"
          ? ["w-32", "w-24", "w-36", "w-28"].map((width) => (
              <span key={width} className="flex items-center gap-2.5 border-border border-b pb-2.5">
                <span className="size-4 shrink-0 rounded-full bg-muted" />
                <Line className={`${width} bg-muted-foreground/60`} />
                <Line className="ms-auto w-8 bg-muted" />
              </span>
            ))
          : ["w-16", "w-20", "w-14"].map((width) => (
              <span key={width} className="flex flex-col gap-1.5">
                <Line className={`${width} bg-muted-foreground/60`} />
                <span className="block h-6 w-full max-w-64 rounded-control border border-input" />
              </span>
            ))}
      </span>
    </span>
  );
}

/** The kolam line round its five dots, as the wipe's panel carries it. */
export function WipeMark() {
  const lotus = kolamPatterns.lotus;
  return (
    <svg viewBox={kolamViewBox} aria-hidden="true" className="size-14 overflow-visible">
      {lotus.dots.map(([x, y]) => (
        <circle key={`${x} ${y}`} cx={x} cy={y} r={1.2} className="fill-background" />
      ))}
      <path
        d={lotus.line}
        className="fill-none stroke-accent"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** The panel the wipe slides across: the kolam line on the foreground colour. */
function Panel() {
  return (
    <span
      aria-hidden="true"
      data-testid="wipe-panel"
      className="absolute inset-0 flex translate-x-[101%] items-center justify-center bg-foreground group-data-playing/wipe:animate-[docs-wipe-pass_var(--duration-page)_var(--ease-in-out)_both] motion-reduce:hidden"
    >
      <WipeMark />
    </span>
  );
}

/**
 * The "Page changes" demo: a mini app whose page changes, Projects to Settings and back, with the
 * kolam wipe over it. Hovering, focusing or clicking it plays one change; nothing plays on load.
 * The old page stays on top until the panel covers it, or, with reduced motion, fades out in
 * --duration-fast. Beside it, the layout code that adds the wipe to a Next.js app.
 */
export function PageChanges() {
  const [page, setPage] = useState<Page>("projects");
  const [leaving, setLeaving] = useState<Page | null>(null);
  const play = () => {
    if (leaving) return;
    setLeaving(page);
    setPage(page === "projects" ? "settings" : "projects");
  };
  const ended = (event: AnimationEvent<HTMLSpanElement>) => {
    if (event.target === event.currentTarget) setLeaving(null);
  };

  return (
    <div className="not-prose my-6 grid items-stretch overflow-hidden rounded-card border border-border @2xl:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
      <button
        type="button"
        data-testid="page-change-demo"
        data-page={page}
        data-playing={leaving ? "" : undefined}
        onPointerEnter={play}
        onFocus={play}
        onClick={play}
        className="group/wipe @container relative min-h-72 cursor-pointer overflow-hidden border-border border-b outline-none focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-4 lg:border-e lg:border-b-0"
      >
        {/* Its name; the mini app is a picture of a page change, so it is hidden from it. */}
        <span className="sr-only">Play the page change</span>
        <span aria-hidden="true" className="absolute inset-0">
          <MiniPage page={page} />
        </span>
        {leaving ? (
          // The page being left, over the new one until the panel covers it.
          <span
            aria-hidden="true"
            onAnimationEnd={ended}
            className="absolute inset-0 animate-[docs-wipe-leave_var(--duration-page)_linear_both] motion-reduce:animate-[docs-wipe-fade_var(--duration-fast)_linear_both]"
          >
            <MiniPage page={leaving} />
          </span>
        ) : null}
        <Panel />
      </button>
      <CodeBlock
        code={layoutCode}
        language="tsx"
        size="sm"
        wrap
        collapseAfter={false}
        className="bg-code-surface [&>[data-slot=code-block]]:rounded-none"
      />
    </div>
  );
}
