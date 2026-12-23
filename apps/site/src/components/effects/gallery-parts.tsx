import type { ReactNode } from "react";
import * as content from "../../lib/gallery-content";
import { WordmarkGlyph } from "./wordmarks";

/** The drawn parts the carousels, galleries and scroll effects share on the site. */

/** Two tools the wordmarks don't have, drawn the same way: a kite and a drum's two sides. */
const drawn: Readonly<Record<string, ReactNode>> = {
  "kite-mail": <path d="M12 2.5 19 10 12 17.5 5 10zM12 2.5v15M5 10h14M12 17.5c0 2-2.5 1.5-2.5 4" />,
  "tala-calendar": (
    <path d="M4 7.5c0-2 16-2 16 0v9c0 2-16 2-16 0zM4 7.5c0 2 16 2 16 0M8 9l2 8.8M16 9l-2 8.8" />
  ),
};

/** Each tool keeps its own colour from the chart set. */
const colours = ["chart-1", "chart-2", "chart-3", "chart-4", "chart-5"];

/** The tools a product works with, each a link. */
export const tools = content.tools.map(({ id, label }, at) => ({
  label,
  href: `#${id}`,
  icon: (
    <span
      className="grid text-2xl"
      style={{ color: `var(--${colours[at % colours.length]}, var(--accent))` }}
    >
      {drawn[id] ? (
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          focusable={false}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="size-[1.35em]"
        >
          {drawn[id]}
        </svg>
      ) : (
        <WordmarkGlyph id={id as Parameters<typeof WordmarkGlyph>[0]["id"]} />
      )}
    </span>
  ),
}));

/** The product in the middle: a sikku loop round four dots on its own colour. */
export function Mark({ className }: { className: string }) {
  return (
    <span
      role="img"
      aria-label="Teak & Loom"
      className={`grid place-items-center rounded-[30%] bg-primary text-primary-foreground shadow-lg ${className}`}
    >
      <svg
        viewBox="0 0 32 32"
        aria-hidden="true"
        focusable={false}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
        className="size-3/5"
      >
        <path d="M16 3.5 28.5 16 16 28.5 3.5 16z" />
        <rect x="8" y="8" width="16" height="16" rx="3" />
        <circle cx="16" cy="16" r="1.6" fill="currentColor" stroke="none" />
        <circle cx="16" cy="9" r="1.2" fill="currentColor" stroke="none" />
        <circle cx="16" cy="23" r="1.2" fill="currentColor" stroke="none" />
        <circle cx="9" cy="16" r="1.2" fill="currentColor" stroke="none" />
        <circle cx="23" cy="16" r="1.2" fill="currentColor" stroke="none" />
      </svg>
    </span>
  );
}

/** Houses to stay in as cards, each with its picture on top. */
export const houseCards = (height: string) =>
  content.houses.slice(0, 4).map(({ src, alt, title, text }) => (
    <div key={title}>
      <img src={src} alt={alt} className={`block w-full object-cover ${height}`} />
      <div className="p-5">
        <p className="m-0 font-semibold text-foreground text-lg">{title}</p>
        <p className="m-0 mt-1 text-muted-foreground text-sm">{text}</p>
      </div>
    </div>
  ));

/** A year of walks as panels, each a picture over its month. */
export const journeyPanels = (height: string) =>
  content.journeys.map(({ src, alt, title, text }) => (
    <div key={title}>
      <img src={src} alt={alt} className={`block w-full rounded-surface object-cover ${height}`} />
      <p className="m-0 mt-3 font-semibold text-foreground text-lg">{title}</p>
      <p className="m-0 mt-1 text-muted-foreground text-sm">{text}</p>
    </div>
  ));

/** The bookings screen of a small stays business. */
export function Bookings() {
  return (
    <div className="flex flex-col gap-4 p-5">
      <div className="flex items-end justify-between">
        <div>
          <p className="m-0 text-muted-foreground text-xs">Laterite Stays</p>
          <p className="m-0 font-semibold text-foreground text-lg">This week</p>
        </div>
        <p className="m-0 font-semibold text-2xl text-foreground tabular-nums">₹40,000</p>
      </div>
      <div className="flex h-16 items-end gap-1.5" aria-hidden="true">
        {[38, 52, 44, 70, 62, 96, 84].map((share) => (
          <span
            key={share}
            className="flex-1 rounded-sm bg-accent"
            style={{ height: `${share}%`, opacity: 0.35 + share / 150 }}
          />
        ))}
      </div>
      <div className="flex flex-col">
        {content.bookings.map(({ house, guest, total, state }) => (
          <div
            key={house}
            className="flex items-center gap-3 border-border border-t py-2.5 text-sm"
          >
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate font-medium text-foreground">{house}</span>
              <span className="truncate text-muted-foreground text-xs">{guest}</span>
            </span>
            <span className="text-muted-foreground text-xs">{state}</span>
            <span className="text-foreground tabular-nums">{total}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
