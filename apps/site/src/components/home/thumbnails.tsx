import type { CSSProperties, ReactNode } from "react";
import type { ThumbnailKind } from "./content";

// Small static drawings of whole screens: a quiet page in the theme's neutrals with one accent mark
// each. All are decorative; the card around each one hides it from assistive technology.

/** A bar standing for a line of text: `ink` for a title, plain for body text. */
function Line({ width, ink = false }: { width: number; ink?: boolean }) {
  return (
    <i
      className={`block h-1.5 shrink-0 rounded-full ${ink ? "bg-foreground/70" : "bg-foreground/12"}`}
      style={{ width: `${width}%` }}
    />
  );
}

const box = "rounded-md border border-border";
const accentWash = "bg-[color-mix(in_oklab,var(--accent)_12%,var(--background))]";

function Marketing() {
  return (
    <div className="grid content-start gap-[0.4375rem] p-3.5">
      <div className="mb-3.5 flex items-center gap-1.5">
        <Line width={14} ink />
        <span className="flex-1" />
        <Line width={10} />
        <Line width={10} />
      </div>
      <Line width={62} ink />
      <Line width={44} ink />
      <Line width={50} />
      <span className="mt-1.5 block h-4.5 w-16 rounded-md bg-accent" />
    </div>
  );
}

function Dashboard() {
  return (
    <div className="grid h-full grid-cols-[3.5rem_1fr] gap-3">
      <div className="grid content-start gap-2 border-border border-e px-2.5 py-3.5">
        <Line width={70} ink />
        <Line width={60} />
        <Line width={50} />
        <Line width={64} />
      </div>
      <div className="grid content-start gap-2.5 pe-3.5 pt-3.5">
        <div className="grid grid-cols-3 gap-1.5">
          <b className={`h-7.5 ${box}`} />
          <b className={`h-7.5 ${box}`} />
          <b className={`h-7.5 ${box}`} />
        </div>
        <svg
          aria-hidden="true"
          viewBox="0 0 100 40"
          preserveAspectRatio="none"
          className="h-17.5 w-full"
        >
          <path
            d="M0 34 C15 30 22 18 35 22 S58 8 70 14 88 4 100 6"
            fill="none"
            stroke="var(--accent)"
            strokeWidth={2}
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </div>
    </div>
  );
}

function Store() {
  return (
    <div className="grid grid-cols-3 content-start gap-2.5 p-3.5">
      {[0, 1, 2].map((index) => (
        <div key={index} className="grid gap-1.5">
          <span
            className={`block h-20.5 rounded-md ${index === 1 ? "bg-[color-mix(in_oklab,var(--accent)_18%,var(--background))]" : "bg-foreground/6"}`}
          />
          <Line width={70} ink />
          <Line width={40} />
        </div>
      ))}
    </div>
  );
}

function Table() {
  return (
    <div className="grid content-start px-3 py-1.5">
      {[0, 1, 2, 3, 4].map((index) => (
        <div
          key={index}
          className={`grid h-7.25 grid-cols-[0.75rem_1fr_3.75rem_2.5rem] items-center gap-2.5 border-border border-b ${index === 2 ? `-mx-3 px-3 ${accentWash}` : ""}`}
        >
          <span
            className={`size-2.5 rounded-xs border ${index === 2 ? "border-foreground bg-foreground" : "border-foreground/12"}`}
          />
          {[index === 0, false, false].map((ink, column) => (
            <i
              key={column}
              className={`block h-1.5 rounded-full ${ink ? "bg-foreground/70" : "bg-foreground/12"}`}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

function Chat() {
  return (
    <div className="relative grid h-full content-start gap-2.5 p-3.5">
      <span className="block w-[46%] justify-self-end rounded-[0.625rem] bg-foreground/6 p-2">
        <Line width={100} />
      </span>
      <div className="grid gap-[0.4375rem]">
        <Line width={88} ink />
        <Line width={70} ink />
        <Line width={52} ink />
      </div>
      <span className={`absolute inset-x-3 bottom-3 h-6.5 rounded-lg border border-border`}>
        <span className="absolute end-1 top-1 size-4 rounded-[0.3125rem] bg-accent" />
      </span>
    </div>
  );
}

function Mail() {
  return (
    <div className="grid h-full grid-cols-[42%_1fr]">
      <div className="border-border border-e">
        {[0, 1, 2, 3].map((index) => (
          <div
            key={index}
            className={`grid gap-1.25 border-border border-b p-2.5 ${index === 1 ? accentWash : ""}`}
          >
            <Line width={50} ink />
            <Line width={80} />
          </div>
        ))}
      </div>
      <div className="grid content-start gap-2 p-3.5">
        <Line width={60} ink />
        <Line width={90} />
        <Line width={84} />
        <Line width={70} />
      </div>
    </div>
  );
}

function Calendar() {
  return (
    <div className="grid grid-cols-7 content-start gap-1 p-3.5">
      {Array.from({ length: 21 }, (_, index) => (
        <span
          key={index}
          className={`block h-10 rounded-[0.3125rem] ${index === 9 ? "bg-accent" : [3, 10, 16].includes(index) ? "bg-foreground/12" : "bg-foreground/4"}`}
        />
      ))}
    </div>
  );
}

function Editor() {
  return (
    <div className="grid content-start gap-[0.4375rem] p-3.5">
      <div className="mb-2 flex gap-1.5 border-border border-b pb-2">
        {[0, 1, 2, 3].map((index) => (
          <b key={index} className="h-2.5 w-4 rounded-xs bg-foreground/12" />
        ))}
      </div>
      <Line width={58} ink />
      <Line width={92} />
      <Line width={86} />
      <span className="block rounded-xs bg-[color-mix(in_oklab,var(--accent)_20%,transparent)] py-0.5">
        <Line width={100} />
      </span>
      <Line width={72} />
    </div>
  );
}

const flowNodes: { left: string; top: string; accent?: boolean }[] = [
  { left: "6%", top: "22%" },
  { left: "52%", top: "14%" },
  { left: "52%", top: "58%", accent: true },
  { left: "80%", top: "38%" },
];

function Workflow() {
  return (
    <div className="relative h-full">
      <svg aria-hidden="true" viewBox="0 0 100 60" className="absolute inset-0 size-full">
        <path
          d="M24 18 C40 18 40 42 56 42 M24 18 H56 M68 30 H80"
          fill="none"
          stroke="var(--border)"
          strokeWidth={1.2}
        />
      </svg>
      {flowNodes.map((node) => (
        <span
          key={node.left + node.top}
          style={{ left: node.left, top: node.top } as CSSProperties}
          className={`absolute h-[22%] w-[18%] rounded-md border bg-background ${node.accent ? "border-accent shadow-[0_0_0_3px_color-mix(in_oklab,var(--accent)_18%,transparent)]" : "border-border"}`}
        />
      ))}
    </div>
  );
}

function Form() {
  return (
    <div className="grid content-start gap-2 p-3.5">
      <Line width={30} />
      <span className={`block h-5.5 ${box}`} />
      <Line width={26} />
      <span className="block h-5.5 rounded-md border border-accent shadow-[0_0_0_3px_color-mix(in_oklab,var(--accent)_16%,transparent)]" />
      <span className="mt-1.5 block h-4.5 w-full rounded-md bg-accent" />
    </div>
  );
}

function Crm() {
  return (
    <div className="grid grid-cols-3 content-start gap-2 p-3.5">
      {[0, 1, 2].map((column) => (
        <div key={column} className="grid content-start gap-1.5">
          <Line width={60} />
          <span
            className={`block h-7.5 rounded-md border bg-background ${column === 1 ? "border-accent" : "border-border"}`}
          />
          <span className={`block h-7.5 bg-background ${box}`} />
          {column !== 2 ? <span className={`block h-7.5 bg-background ${box}`} /> : null}
        </div>
      ))}
    </div>
  );
}

function Bento() {
  return (
    <div className="grid h-full grid-cols-[2fr_1fr] grid-rows-2 gap-1.5 p-3.5">
      <span className="row-span-2 rounded-md bg-foreground/6" />
      <span className="rounded-md bg-[color-mix(in_oklab,var(--accent)_22%,var(--background))]" />
      <span className="rounded-md bg-foreground/6" />
    </div>
  );
}

const drawings: Record<ThumbnailKind, () => ReactNode> = {
  marketing: Marketing,
  dashboard: Dashboard,
  ecommerce: Store,
  "data-table": Table,
  "ai-chat": Chat,
  mail: Mail,
  calendar: Calendar,
  editor: Editor,
  workflow: Workflow,
  form: Form,
  crm: Crm,
  bento: Bento,
};

/** The drawing for one block or template card. */
export function Thumbnail({ kind }: { kind: ThumbnailKind }) {
  const Drawing = drawings[kind];
  return (
    <div
      data-slot="thumbnail"
      data-kind={kind}
      className="relative h-35 overflow-hidden rounded-[0.625rem] border border-border bg-background md:h-40"
    >
      <Drawing />
    </div>
  );
}
