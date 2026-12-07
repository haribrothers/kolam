import type { ReactNode } from "react";
import type { ThumbnailKind } from "./content";

// Small static drawings of whole screens, made of token-coloured bars. All are decorative: the
// card or window around each one hides it from assistive technology.

/** A bar standing for a line of text: `ink` for a title, `soft` for body text. */
const ink = "block shrink-0 rounded-full bg-foreground";
const mid = "block shrink-0 rounded-full bg-muted-foreground";
const soft = "block shrink-0 rounded-full bg-border";
const tiny = "text-[0.4375rem] leading-none";

const chartBars = [40, 55, 48, 70, 62, 78, 92];

/** A dashboard: a sidebar, three stat cards and a bar chart whose last bar is the accent. */
export function DashboardSketch() {
  return (
    <div className="flex h-full w-full">
      <div className="flex w-[22%] flex-col gap-1.5 border-border border-e bg-background-sunken p-2">
        <span className={`${ink} h-1.5 w-[70%]`} />
        <span className={`${soft} h-1.5 w-[60%]`} />
        <span className="block h-1.5 w-[80%] shrink-0 rounded-full bg-nav-active" />
        <span className={`${soft} h-1.5 w-[50%]`} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2 p-2.5">
        <div className="flex gap-1.5">
          {[0, 1, 2].map((n) => (
            <div
              key={n}
              className="flex flex-1 flex-col gap-1 rounded-sm border border-border p-1.5"
            >
              <span className={`${soft} h-1 w-1/2`} />
              <span className={`${ink} h-2 w-[70%]`} />
            </div>
          ))}
        </div>
        <div
          data-slot="sketch-chart"
          className="flex min-h-0 flex-1 items-end gap-[5px] rounded-sm border border-border p-1.5"
        >
          {chartBars.map((height, index) => (
            <span
              key={height}
              style={{ height: `${height}%` }}
              className={`flex-1 rounded-t-xs bg-accent ${index === chartBars.length - 1 ? "" : "opacity-30"}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

/** A mail client: a list with the first row selected, and the open message. */
export function ListSketch() {
  return (
    <div className="flex h-full w-full">
      <div className="flex w-[42%] flex-col border-border border-e">
        {[0, 1, 2, 3].map((n) => (
          <div
            key={n}
            className={`flex flex-col gap-1 border-border border-b px-2 py-[7px] ${n === 0 ? "bg-nav-active shadow-[inset_2px_0_0_var(--accent)]" : ""}`}
          >
            <span className={`${n < 2 ? ink : mid} h-[5px] w-[60%]`} />
            <span className={`${soft} h-1 w-[85%]`} />
          </div>
        ))}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 p-2.5">
        <span className={`${ink} h-[7px] w-[70%]`} />
        <span className={`${soft} h-1 w-[95%]`} />
        <span className={`${soft} h-1 w-[90%]`} />
        <span className={`${soft} h-1 w-[60%]`} />
      </div>
    </div>
  );
}

const eventTone = {
  accent: "bg-accent-subtle shadow-[inset_2px_0_0_var(--accent)]",
  info: "bg-info-subtle shadow-[inset_2px_0_0_var(--info-text)]",
  success: "bg-success-subtle shadow-[inset_2px_0_0_var(--success)]",
} as const;

const week: { day: string; gap?: number; height: number; tone: keyof typeof eventTone }[] = [
  { day: "Mon", height: 30, tone: "accent" },
  { day: "Tue", gap: 14, height: 22, tone: "info" },
  { day: "Wed", height: 40, tone: "accent" },
  { day: "Thu", gap: 26, height: 18, tone: "success" },
  { day: "Fri", height: 20, tone: "info" },
];

/** A work week: one event a day and the line of the current time. */
export function WeekSketch() {
  return (
    <div className="relative grid h-full w-full grid-cols-5 gap-1 p-2.5">
      {week.map((column) => (
        <div key={column.day} className="flex flex-col gap-1">
          <span className={`${tiny} text-center text-muted-foreground`}>{column.day}</span>
          {column.gap ? <span style={{ height: `${column.gap}%` }} /> : null}
          <span
            style={{ height: `${column.height}%` }}
            className={`rounded-xs ${eventTone[column.tone]}`}
          />
        </div>
      ))}
      <span className="absolute inset-x-2.5 top-[52%] h-[1.5px] bg-accent" />
    </div>
  );
}

const tableRows = [
  { status: "Paid", tone: "bg-success-subtle text-success-text" },
  { status: "Due", tone: "bg-warning-subtle text-warning-text" },
  { status: "Paid", tone: "bg-success-subtle text-success-text" },
  { status: "Late", tone: "bg-danger-subtle text-danger-text" },
];

const pipeline = [
  { stage: "Lead", cards: 3, marked: -1 },
  { stage: "Proposal", cards: 2, marked: 0 },
  { stage: "Won", cards: 1, marked: -1 },
];

const board = [
  { tone: "border-s-accent", cards: 3 },
  { tone: "border-s-info-text", cards: 2 },
  { tone: "border-s-success", cards: 1 },
];

/** A screen sketch for a marquee card or a kit. It fills the frame it is put in. */
export function Thumbnail({ kind }: { kind: ThumbnailKind }) {
  switch (kind) {
    case "marketing":
      return (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-linear-to-b from-surface to-background-sunken p-3">
          <span
            className={`${tiny} rounded-full bg-accent-subtle px-[7px] py-1 font-semibold text-[0.5625rem] text-accent-text`}
          >
            New
          </span>
          <span className={`${ink} h-[9px] w-[62%]`} />
          <span className={`${ink} h-[9px] w-[44%]`} />
          <span className={`${soft} h-[5px] w-[54%]`} />
          <span className="mt-1 flex gap-1.5">
            <span className="h-3.5 w-11 rounded-xs bg-primary" />
            <span className="h-3.5 w-11 rounded-xs border border-input" />
          </span>
        </div>
      );
    case "dashboard":
      return <DashboardSketch />;
    case "ecommerce":
      return (
        <div className="grid h-full w-full grid-cols-3 gap-2 p-2.5">
          {["bg-warning-subtle", "bg-success-subtle", "bg-info-subtle"].map((tone) => (
            <div key={tone} className="flex flex-col gap-[5px]">
              <span className={`flex-1 rounded-sm ${tone}`} />
              <span className={`${soft} h-[5px] w-[80%]`} />
              <span className={`${ink} h-1.5 w-[40%]`} />
            </div>
          ))}
        </div>
      );
    case "data-table":
      return (
        <div className="flex h-full w-full flex-col p-2.5">
          <div className="flex gap-2 rounded-xs bg-background-sunken p-1.5">
            <span className="block h-[5px] w-[30%] rounded-full bg-input" />
            <span className="block h-[5px] w-[25%] rounded-full bg-input" />
            <span className="block h-[5px] w-[20%] rounded-full bg-input" />
          </div>
          {tableRows.map((row, index) => (
            <div
              key={index}
              className={`flex items-center gap-2 border-border border-b px-1.5 py-[7px] ${index === 1 ? "bg-nav-active" : ""}`}
            >
              <span className={`${mid} h-[5px] w-[30%]`} />
              <span className={`${soft} h-[5px] w-[25%]`} />
              <span className="flex w-[22%]">
                <span className={`${tiny} rounded-full px-1.5 py-0.5 ${row.tone}`}>
                  {row.status}
                </span>
              </span>
              <span className={`${ink} h-[5px] w-[14%]`} />
            </div>
          ))}
        </div>
      );
    case "ai-chat":
      return (
        <div className="flex h-full w-full flex-col justify-end gap-1.5 p-2.5">
          <span className="self-end rounded-lg rounded-ee-xs bg-primary px-2 py-1.5 text-[0.5rem] text-primary-foreground leading-none">
            Add pricing
          </span>
          <span
            className={`${tiny} self-start rounded-full bg-muted px-[7px] py-1 font-mono text-foreground`}
          >
            ✓ kolam add pricing-03
          </span>
          <span className="flex w-[70%] flex-col gap-1 self-start rounded-lg rounded-es-xs bg-muted p-1.5">
            <span className="block h-[5px] w-[90%] rounded-full bg-input" />
            <span className="block h-[5px] w-[60%] rounded-full bg-input" />
          </span>
          <span className="flex items-center gap-1.5 rounded-md border border-input py-[5px] ps-2 pe-1.5">
            <span className={`${soft} h-[5px] w-[40%]`} />
            <span className="ms-auto size-3.5 rounded-xs bg-accent" />
          </span>
        </div>
      );
    case "mail":
      return <ListSketch />;
    case "calendar":
      return <WeekSketch />;
    case "editor":
      return (
        <div className="flex h-full w-full flex-col gap-[7px] p-2.5">
          <div className="flex gap-[7px] rounded-sm border border-border px-1.5 py-1 text-[0.5rem] text-muted-foreground leading-none">
            <b className="text-foreground">B</b>
            <i>I</i>
            <span>H2</span>
            <span>•</span>
            <span>“</span>
          </div>
          <span className={`${ink} h-[9px] w-[55%]`} />
          <span className={`${soft} h-[5px] w-[95%]`} />
          <span className={`${soft} h-[5px] w-[88%]`} />
          <span className="flex items-center gap-1">
            <span className={`${soft} h-[5px] w-[30%]`} />
            <span
              className={`${tiny} rounded-xs bg-accent-subtle px-[5px] py-0.5 text-accent-text`}
            >
              @motion
            </span>
            <span className={`${soft} h-[5px] w-[25%]`} />
          </span>
          <span className={`${soft} h-[5px] w-[70%]`} />
        </div>
      );
    case "workflow":
      return (
        <svg
          aria-hidden="true"
          focusable={false}
          viewBox="0 0 200 120"
          preserveAspectRatio="xMidYMid meet"
          className="size-full"
        >
          <path
            d="M62 32 C90 32 90 60 118 60 M62 88 C90 88 90 60 118 60"
            className="fill-none stroke-input"
            strokeWidth="1.5"
          />
          <rect x="14" y="20" width="48" height="24" rx="6" className="fill-surface stroke-input" />
          <rect x="14" y="76" width="48" height="24" rx="6" className="fill-surface stroke-input" />
          <rect
            x="118"
            y="46"
            width="66"
            height="28"
            rx="7"
            className="fill-surface stroke-accent"
            strokeWidth="1.5"
          />
          <rect x="22" y="29" width="30" height="5" rx="2.5" className="fill-muted-foreground" />
          <rect x="22" y="85" width="26" height="5" rx="2.5" className="fill-muted-foreground" />
          <rect x="128" y="57" width="40" height="6" rx="3" className="fill-foreground" />
          <circle cx="62" cy="32" r="3" className="fill-accent" />
          <circle cx="62" cy="88" r="3" className="fill-accent" />
        </svg>
      );
    case "form":
      return (
        <div className="flex h-full w-full flex-col gap-1.5 p-2.5">
          <span className={`${mid} h-[5px] w-[30%]`} />
          <span className="h-4 shrink-0 rounded-xs border border-input" />
          <span className={`${mid} h-[5px] w-[40%]`} />
          <span className="h-4 shrink-0 rounded-xs border border-accent" />
          <span className="flex items-center gap-1.5">
            <span className="size-3 rounded-xs bg-primary" />
            <span className={`${soft} h-[5px] w-1/2`} />
          </span>
          <span className="mt-auto h-[18px] shrink-0 rounded-xs bg-primary" />
        </div>
      );
    case "crm":
      return (
        <div className="grid h-full w-full grid-cols-3 gap-1.5 p-2.5">
          {pipeline.map((column) => (
            <div key={column.stage} className="flex flex-col gap-[5px] rounded-sm bg-muted p-[5px]">
              <span className={`${tiny} font-semibold text-muted-foreground`}>{column.stage}</span>
              {Array.from({ length: column.cards }, (_, n) => (
                <span
                  key={n}
                  className={`flex flex-col gap-[3px] rounded-xs bg-surface p-[5px] ${n === column.marked ? "shadow-[inset_2px_0_0_var(--accent)]" : ""}`}
                >
                  <span className={`${ink} h-1 w-[70%]`} />
                  <span className={`${soft} h-1 w-[40%]`} />
                </span>
              ))}
            </div>
          ))}
        </div>
      );
    case "bento":
      return (
        <div className="grid h-full w-full grid-cols-[2fr_1fr_1fr] grid-rows-2 gap-1.5 p-2.5">
          <span className="row-span-2 rounded-md bg-accent-subtle" />
          <span className="rounded-md bg-muted" />
          <span className="rounded-md bg-success-subtle" />
          <span className="col-span-2 rounded-md bg-primary" />
        </div>
      );
    case "kit-calendar":
      return (
        <div className="flex h-full w-full flex-col">
          <div className="flex h-3.5 shrink-0 items-center border-border border-b px-[7px]">
            <span className={`${ink} h-1 w-[30%]`} />
          </div>
          <div className="grid flex-1 grid-cols-5 px-1 pt-1 pb-1.5">
            <span className="border-nav-active border-s" />
            <span className="relative border-nav-active border-s">
              <span
                className={`absolute inset-x-0.5 top-[30%] h-[40%] rounded-xs ${eventTone.accent}`}
              />
            </span>
            <span className="border-nav-active border-s" />
            <span className="relative border-nav-active border-s">
              <span
                className={`absolute inset-x-0.5 top-[4%] h-[30%] rounded-xs ${eventTone.info}`}
              />
            </span>
            <span className="relative border-nav-active border-s">
              <span
                className={`absolute inset-x-0.5 top-[22%] h-[45%] rounded-xs ${eventTone.success}`}
              />
            </span>
          </div>
        </div>
      );
    case "kit-kanban":
      return (
        <div className="flex h-full w-full flex-col">
          <div className="flex h-3.5 shrink-0 items-center border-border border-b px-[7px]">
            <span className={`${ink} h-1 w-[30%]`} />
          </div>
          <div className="grid flex-1 grid-cols-3 items-start gap-1 p-[5px]">
            {board.map((column) => (
              <div key={column.tone} className="flex flex-col gap-1 rounded-xs bg-muted p-1">
                {Array.from({ length: column.cards }, (_, n) => (
                  <span
                    key={n}
                    className={`h-3.5 rounded-xs border border-border bg-surface ${n === 0 ? `border-s-2 ${column.tone}` : ""}`}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      );
    case "kit-chat":
      return (
        <div className="flex h-full w-full flex-col gap-[5px] p-[7px]">
          <span className="h-3 w-[55%] self-end rounded-sm rounded-ee-xs bg-primary" />
          <span className="flex items-start gap-1">
            <span className="size-2.5 shrink-0 rounded-full bg-accent" />
            <span className="flex flex-1 flex-col gap-[3px]">
              <span className={`${soft} h-1`} />
              <span className={`${soft} h-1 w-3/4`} />
            </span>
          </span>
          <span className="mt-auto flex h-3.5 shrink-0 items-center justify-end rounded-xs border border-input px-0.5">
            <span className="size-2.5 rounded-xs bg-accent" />
          </span>
        </div>
      );
  }
}

/** A browser window around a sketch: three dots, an address bar and the screen below. */
export function MockWindow({
  className = "",
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      data-slot="mock-window"
      className={`flex w-full flex-col overflow-hidden rounded-card border border-border bg-surface shadow-overlay ${className}`}
    >
      <div className="flex h-7.5 shrink-0 items-center gap-2.5 border-border border-b bg-background-sunken px-3">
        <span className="flex gap-[5px]">
          <span className="size-2 rounded-full bg-input" />
          <span className="size-2 rounded-full bg-input" />
          <span className="size-2 rounded-full bg-input" />
        </span>
        <span className="mx-[15%] h-3.5 flex-1 rounded-full bg-nav-active" />
      </div>
      <div className="relative min-h-0 flex-1">{children}</div>
    </div>
  );
}
