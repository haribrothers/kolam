import type { ReactNode } from "react";

/**
 * Small parts for the gallery scenes of the effects and the motion presets: a window, a terminal,
 * placeholder bars, list rows and the pointer. Each scene is a made-up product, simplified: real
 * words only on what moves, quiet bars for the rest, all in the theme's tokens so dark mode and
 * other themes restyle it. They are drawn for the galleries only and never ship in a registry item.
 */

export const join = (...parts: (string | false | undefined)[]) => parts.filter(Boolean).join(" ");

const barTones = {
  quiet: { h: "h-1.5", colour: "bg-border" },
  strong: { h: "h-2", colour: "bg-muted-foreground" },
  title: { h: "h-2", colour: "bg-faint-foreground" },
  faint: { h: "h-1.5", colour: "bg-muted" },
};

/**
 * A placeholder line in place of text: quiet by default, `strong` for a heading, `title` for a
 * quieter one, such as a page's title in an app's header.
 */
export function Bar({
  w,
  h,
  tone = "quiet",
  className,
}: {
  /** The width, as a class: `w-16`. */
  w: string;
  /** The height, as a class, in place of the tone's own. */
  h?: string;
  tone?: keyof typeof barTones;
  className?: string;
}) {
  return (
    <span
      className={join(
        "block shrink-0 rounded-full",
        h ?? barTones[tone].h,
        barTones[tone].colour,
        w,
        className,
      )}
    />
  );
}

/** The three window buttons at the start of a title bar, in quiet greys. */
function Lights({ className }: { className?: string }) {
  return (
    <span className={join("flex shrink-0 gap-1", className)}>
      <span className="size-2 rounded-full bg-current" />
      <span className="size-2 rounded-full bg-current" />
      <span className="size-2 rounded-full bg-current" />
    </span>
  );
}

/**
 * A browser window, cropped by the scene: place it with `className` so it runs off an edge. Its
 * bar holds the window buttons and an address pill; the page goes in `children`. A `bleed` window
 * runs off the scene's end and bottom edges, so only its top-start corner is rounded, and it sits
 * flat, with no shadow.
 */
export function Browser({
  className,
  bleed = false,
  children,
}: {
  className?: string;
  bleed?: boolean;
  children?: ReactNode;
}) {
  return (
    <div
      className={join(
        "absolute flex flex-col overflow-hidden border border-border bg-surface",
        bleed ? "rounded-ss-overlay" : "rounded-overlay shadow-overlay",
        className,
      )}
    >
      <div className="flex h-7 shrink-0 items-center gap-3 border-border border-b bg-background px-2.5">
        <Lights className="text-border" />
        <span className="h-3.5 w-2/5 max-w-40 rounded-full bg-muted" />
      </div>
      <div className="relative flex min-h-0 flex-1 flex-col">{children}</div>
    </div>
  );
}

/** A terminal window on the code surface, cropped by the scene like a `Browser`. */
export function Terminal({ className, children }: { className?: string; children?: ReactNode }) {
  return (
    <div
      className={join(
        "absolute flex flex-col overflow-hidden rounded-overlay border border-border bg-code-surface font-mono text-code-text shadow-overlay",
        className,
      )}
    >
      <div className="flex h-7 shrink-0 items-center px-2.5">
        <Lights className="text-code-comment opacity-50" />
      </div>
      {/* Scrolled to the newest line, as a terminal is: older output runs off the top. */}
      <div className="flex min-h-0 flex-1 flex-col justify-end gap-2.5 overflow-hidden px-3.5 pb-14 text-[0.6875rem] leading-4 @xs:text-xs">
        {children}
      </div>
    </div>
  );
}

/** The pointer, drawn over what it rests on. */
export function Pointer({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 22"
      aria-hidden="true"
      className={join("pointer-events-none absolute h-5 w-4.5 text-foreground", className)}
    >
      <path
        d="M2 1.5v16l4.3-4.1 2.8 6.4 2.9-1.3-2.8-6.3H15z"
        fill="currentColor"
        className="stroke-surface"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * A row of a list: an avatar, a line in place of its text and a short value at the end.
 * `children` replaces the avatar and the line, for a row with more to it.
 */
export function Row({
  w = "w-20",
  className,
  children,
}: {
  /** The width of the line, as a class. */
  w?: string;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <span className={join("flex items-center gap-2 border-muted border-b px-3 py-1.75", className)}>
      {children ?? (
        <>
          <span className="size-3.5 shrink-0 rounded-full bg-muted" />
          <Bar w={w} />
        </>
      )}
      <Bar w="w-5.5" className="ms-auto" />
    </span>
  );
}

/** A small tick, for a feature list. */
export function Tick({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={join("size-2.5 shrink-0", className)}
    >
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}
