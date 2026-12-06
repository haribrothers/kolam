import type { ReactNode } from "react";
import type { ThumbnailKind } from "./content";

// Small static drawings of whole screens, made of token-coloured bars. All are decorative.

const bar = "rounded-full bg-skeleton";
const ink = "rounded-full bg-foreground";

function Frame({ className = "", children }: { className?: string; children: ReactNode }) {
  return (
    <div
      aria-hidden="true"
      className={`relative h-full w-full overflow-hidden rounded-lg border border-border bg-surface ${className}`}
    >
      {children}
    </div>
  );
}

function Bars({ heights }: { heights: number[] }) {
  return (
    <div className="flex h-full items-end gap-1.5">
      {heights.map((height, index) => (
        <span
          key={index}
          style={{ height: `${height}%` }}
          className={`flex-1 rounded-t-xs ${index === heights.length - 1 ? "bg-accent" : "bg-accent-subtle"}`}
        />
      ))}
    </div>
  );
}

export function WeekGrid({ className = "" }: { className?: string }) {
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri"];
  return (
    <div className={`flex h-full flex-col gap-1.5 p-2 ${className}`}>
      <div className="grid grid-cols-5 text-center text-[0.5rem] text-muted-foreground">
        {days.map((day) => (
          <span key={day}>{day}</span>
        ))}
      </div>
      <div className="relative grid flex-1 grid-cols-5 gap-1">
        <span className="h-6 rounded-xs border-accent border-s-2 bg-accent-subtle" />
        <span className="mt-4 h-5 rounded-xs border-info-text border-s-2 bg-info-subtle" />
        <span className="h-9 rounded-xs border-accent border-s-2 bg-accent-subtle" />
        <span className="mt-7 h-4 rounded-xs border-success border-s-2 bg-success-subtle" />
        <span className="h-4 rounded-xs border-info-text border-s-2 bg-info-subtle" />
        <span className="absolute inset-x-0 top-1/2 h-px bg-accent" />
      </div>
    </div>
  );
}

function DashboardSketch() {
  return (
    <div className="flex h-full">
      <div className="flex w-1/4 flex-col gap-1.5 border-border border-e bg-background-sunken p-2">
        <span className={`${ink} h-1.5 w-4/5`} />
        <span className={`${bar} h-1 w-3/5`} />
        <span className={`${bar} h-1 w-2/3`} />
      </div>
      <div className="flex flex-1 flex-col gap-2 p-2">
        <div className="grid grid-cols-3 gap-1.5">
          {[0, 1, 2].map((n) => (
            <div key={n} className="rounded-xs border border-border p-1.5">
              <span className={`${ink} block h-1.5 w-3/4`} />
            </div>
          ))}
        </div>
        <div className="flex-1 rounded-xs border border-border p-2">
          <Bars heights={[30, 45, 40, 62, 55, 70, 92]} />
        </div>
      </div>
    </div>
  );
}

function ListSketch() {
  return (
    <div className="flex h-full">
      <div className="flex w-2/5 flex-col border-border border-e">
        {[0, 1, 2, 3].map((n) => (
          <div
            key={n}
            className={`flex flex-col gap-1 border-border border-b p-2 ${n === 0 ? "border-s-2 border-s-accent bg-muted" : ""}`}
          >
            <span className={`${ink} h-1.5 w-3/4`} />
            <span className={`${bar} h-1 w-full`} />
          </div>
        ))}
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-2">
        <span className={`${ink} h-1.5 w-3/4`} />
        <span className={`${bar} h-1 w-full`} />
        <span className={`${bar} h-1 w-2/3`} />
      </div>
    </div>
  );
}

/** A screen sketch for a marquee card or a kit. */
export function Thumbnail({ kind }: { kind: ThumbnailKind }) {
  switch (kind) {
    case "marketing":
      return (
        <Frame className="flex flex-col items-center justify-center gap-2 bg-background-sunken p-4">
          <span className={`${ink} h-2 w-4/5`} />
          <span className={`${ink} h-2 w-3/5`} />
          <span className={`${bar} h-1 w-1/2`} />
          <div className="mt-1 flex gap-2">
            <span className="h-3 w-10 rounded-xs bg-primary" />
            <span className="h-3 w-10 rounded-xs border border-border bg-surface" />
          </div>
        </Frame>
      );
    case "dashboard":
      return (
        <Frame>
          <DashboardSketch />
        </Frame>
      );
    case "ecommerce":
      return (
        <Frame className="grid grid-cols-3 gap-2 p-2">
          {["bg-accent-subtle", "bg-success-subtle", "bg-info-subtle"].map((tone) => (
            <div key={tone} className="flex flex-col gap-1.5">
              <span className={`flex-1 rounded-xs ${tone}`} />
              <span className={`${bar} h-1 w-4/5`} />
              <span className={`${ink} h-1.5 w-1/2`} />
            </div>
          ))}
        </Frame>
      );
    case "data-table":
      return (
        <Frame className="flex flex-col p-2">
          {["Paid", "Due", "Paid", "Late"].map((status, index) => (
            <div
              key={index}
              className={`flex flex-1 items-center gap-2 border-border border-b px-1 ${index === 1 ? "bg-muted" : ""}`}
            >
              <span className={`${bar} h-1 w-1/4`} />
              <span className={`${bar} h-1 flex-1`} />
              <span
                className={`rounded-badge px-1 text-[0.5rem] ${status === "Paid" ? "bg-success-subtle text-success-text" : status === "Due" ? "bg-warning-subtle text-warning-text" : "bg-danger-subtle text-danger-text"}`}
              >
                {status}
              </span>
              <span className={`${ink} h-1 w-1/6`} />
            </div>
          ))}
        </Frame>
      );
    case "ai-chat":
      return (
        <Frame className="flex flex-col justify-between gap-2 p-2">
          <span className="ms-auto h-3 w-3/5 rounded-full bg-primary" />
          <div className="flex items-start gap-1.5">
            <span className="mt-0.5 size-2 shrink-0 rounded-full bg-accent" />
            <div className="flex flex-1 flex-col gap-1">
              <span className={`${bar} h-1 w-full`} />
              <span className={`${bar} h-1 w-3/4`} />
            </div>
          </div>
          <div className="flex items-center justify-between rounded-full border border-border px-2 py-1">
            <span className={`${bar} h-1 w-1/2`} />
            <span className="size-2 rounded-xs bg-accent" />
          </div>
        </Frame>
      );
    case "mail":
      return (
        <Frame>
          <ListSketch />
        </Frame>
      );
    case "calendar":
      return (
        <Frame>
          <WeekGrid />
        </Frame>
      );
    case "kanban":
      return (
        <Frame className="grid grid-cols-3 gap-1.5 p-2">
          {[
            ["border-s-accent", 2],
            ["border-s-info-text", 2],
            ["border-s-success", 1],
          ].map(([tone, count]) => (
            <div key={String(tone)} className="flex flex-col gap-1.5">
              {Array.from({ length: Number(count) }, (_, n) => (
                <span
                  key={n}
                  className={`h-3 rounded-xs border border-border border-s-2 bg-surface ${tone}`}
                />
              ))}
            </div>
          ))}
        </Frame>
      );
    case "editor":
      return (
        <Frame className="flex flex-col gap-2 p-2">
          <div className="flex items-center gap-2 rounded-xs border border-border px-1.5 py-0.5 font-semibold text-[0.5rem] text-muted-foreground">
            <span>B</span>
            <span className="italic">I</span>
            <span>H2</span>
          </div>
          <span className={`${ink} h-2 w-3/4`} />
          <span className={`${bar} h-1 w-full`} />
          <div className="flex items-center gap-1.5">
            <span className={`${bar} h-1 w-1/3`} />
            <span className="rounded-badge bg-accent-subtle px-1 text-[0.5rem] text-accent-text">
              @motion
            </span>
          </div>
          <span className={`${bar} h-1 w-2/3`} />
        </Frame>
      );
    case "workflow":
      return (
        <Frame className="p-2">
          <svg aria-hidden="true" viewBox="0 0 120 70" className="size-full" focusable={false}>
            <path
              d="M38 18 C58 18 58 35 78 35 M38 52 C58 52 58 35 78 35"
              className="fill-none stroke-border"
              strokeWidth="1.5"
            />
            <rect
              x="6"
              y="11"
              width="32"
              height="14"
              rx="4"
              className="fill-surface stroke-border"
            />
            <rect
              x="6"
              y="45"
              width="32"
              height="14"
              rx="4"
              className="fill-surface stroke-border"
            />
            <rect
              x="78"
              y="26"
              width="36"
              height="18"
              rx="5"
              className="fill-surface stroke-accent"
              strokeWidth="1.5"
            />
            <circle cx="38" cy="18" r="2" className="fill-accent" />
            <circle cx="38" cy="52" r="2" className="fill-accent" />
          </svg>
        </Frame>
      );
    case "form":
      return (
        <Frame className="flex flex-col gap-1.5 p-2">
          <span className={`${ink} h-1.5 w-1/3`} />
          <span className="h-3 rounded-xs border border-border" />
          <span className={`${ink} h-1.5 w-2/5`} />
          <span className="h-3 rounded-xs border border-accent" />
          <span className="mt-auto h-3 rounded-xs bg-primary" />
        </Frame>
      );
    case "crm":
      return (
        <Frame className="grid grid-cols-2 gap-1.5 bg-background-sunken p-2">
          {["Lead", "Proposal"].map((stage) => (
            <div key={stage} className="flex flex-col gap-1.5">
              <span className="text-[0.5rem] text-muted-foreground">{stage}</span>
              {[0, 1, 2].map((n) => (
                <span key={n} className="h-3 rounded-xs border border-border bg-surface" />
              ))}
            </div>
          ))}
        </Frame>
      );
    case "bento":
      return (
        <Frame className="grid grid-cols-3 grid-rows-2 gap-1.5 p-2">
          <span className="col-span-2 rounded-xs bg-accent-subtle" />
          <span className="row-span-2 rounded-xs bg-muted" />
          <span className="rounded-xs bg-muted" />
          <span className="rounded-xs bg-info-subtle" />
        </Frame>
      );
  }
}

/** The Studio band's three mock windows: a dashboard chart, a list and a week calendar. */
export function MockWindow({
  title = true,
  className = "",
  children,
}: {
  title?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={`overflow-hidden rounded-lg border border-border bg-surface shadow-overlay ${className}`}
    >
      {title ? (
        <div className="flex items-center gap-1.5 border-border border-b bg-background-sunken px-3 py-2">
          <span className="size-2 rounded-full bg-skeleton" />
          <span className="size-2 rounded-full bg-skeleton" />
          <span className="size-2 rounded-full bg-skeleton" />
          <span className="mx-auto h-2 w-1/2 rounded-full bg-skeleton" />
        </div>
      ) : null}
      {children}
    </div>
  );
}

export { DashboardSketch, ListSketch };
