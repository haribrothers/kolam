import type { ReactNode } from "react";
import {
  AlertIcon,
  anim,
  Bar,
  Box,
  Btn,
  CheckIcon,
  ChevronDown,
  ChevronRight,
  CloseIcon,
  CopyIcon,
  Face,
  FileIcon,
  Float,
  FolderIcon,
  GripIcon,
  later,
  MoreIcon,
  Panel,
  Pointer,
  SearchIcon,
  Swap,
} from "./parts";
import { Page } from "./scenes-a";

/**
 * Thumbnails for overlays, navigation, data display, feedback, layout and code. Each draws its
 * component near real size, cropped, with real words only on the part the card is about.
 */

const Scrim = () => <span className="absolute inset-0 bg-scrim" />;

function MenuRows({ rows, from = 0 }: { rows: string[]; from?: number }) {
  return (
    <span className="relative flex flex-col">
      <span
        className={`${anim} absolute inset-x-0 h-7 rounded-badge bg-muted thumb-on:translate-y-7`}
        style={{ top: `${from * 1.75}rem` }}
      />
      {rows.map((row) => (
        <span
          key={row}
          className={`relative flex h-7 items-center px-2 ${row === "Delete" ? "text-danger-text" : ""}`}
        >
          {row}
        </span>
      ))}
    </span>
  );
}

export const overlays: Record<string, () => ReactNode> = {
  dialog: () => (
    <>
      <Page />
      <Scrim />
      <Float className={`${anim} start-8 top-7 w-52 p-3.5 text-xs thumb-on:-translate-y-0.5`}>
        <span className="block font-semibold text-sm">Edit profile</span>
        <span className="mt-2 flex h-7 items-center rounded-control border border-input px-2">
          Aisha Khan
        </span>
        <span className="mt-3 flex justify-end gap-1.5">
          <Btn variant="outline" className="h-7 px-2.5">
            Cancel
          </Btn>
          <Btn className={`${anim} h-7 px-2.5 thumb-on:shadow-focus-ring`}>Save</Btn>
        </span>
      </Float>
    </>
  ),
  "alert-dialog": () => (
    <>
      <Page />
      <Scrim />
      <Float className={`${anim} start-8 top-9 w-52 p-3.5 text-xs thumb-on:-translate-y-0.5`}>
        <span className="block font-semibold text-sm">Delete project?</span>
        <span className="mt-1 block text-muted-foreground">This can't be undone.</span>
        <span className="mt-3 flex justify-end gap-1.5">
          <Btn
            variant="outline"
            className={`${anim} h-7 px-2.5 shadow-focus-ring thumb-on:shadow-none`}
          >
            Cancel
          </Btn>
          <Btn variant="danger" className={`${later} h-7 px-2.5 thumb-on:shadow-focus-ring`}>
            Delete
          </Btn>
        </span>
      </Float>
    </>
  ),
  drawer: () => (
    <>
      <Page />
      <Scrim />
      <Float
        className={`${anim} inset-x-3 top-14 -bottom-6 rounded-b-none p-3 text-xs thumb-on:top-10`}
      >
        <span className="mx-auto mb-2.5 block h-1 w-8 rounded-full bg-border" />
        <span className="block font-semibold text-sm">Share link</span>
        <span className="mt-2 flex flex-col gap-1.5">
          <Bar w="w-40" />
          <Bar w="w-28" />
        </span>
      </Float>
    </>
  ),
  sheet: () => (
    <>
      <Page />
      <Scrim />
      <Float
        className={`${anim} -end-1 top-0 bottom-0 w-36 translate-x-6 rounded-e-none p-3 text-xs rtl:-translate-x-6 thumb-on:translate-x-0`}
      >
        <span className="flex items-center justify-between font-semibold text-sm">
          Filters <CloseIcon className="text-muted-foreground" />
        </span>
        <span className="mt-3 flex flex-col gap-2">
          <span className="flex items-center gap-2">
            <Box checked />
            Open
          </span>
          <span className="flex items-center gap-2">
            <Box />
            Closed
          </span>
          <Bar w="w-20" />
        </span>
      </Float>
    </>
  ),
  popover: () => (
    <>
      <div className="absolute start-6 top-5">
        <Btn variant="outline">Dimensions</Btn>
      </div>
      <Float className={`${anim} start-6 top-15 w-48 p-3 text-xs thumb-on:-translate-y-0.5`}>
        <span className="block font-semibold">Dimensions</span>
        {["Width", "Height"].map((label) => (
          <span key={label} className="mt-2 flex items-center gap-2">
            <span className="w-12 text-muted-foreground">{label}</span>
            <span className="flex h-6 flex-1 items-center rounded-control border border-input px-2">
              320 px
            </span>
          </span>
        ))}
      </Float>
    </>
  ),
  "hover-card": () => (
    <>
      <span className="absolute start-6 top-5 text-xs">
        Fixed by <span className="font-medium text-accent-text underline">@aisha</span>
      </span>
      <Float className={`${anim} start-6 top-11 w-52 p-3 text-xs thumb-on:-translate-y-0.5`}>
        <span className="flex items-center gap-2">
          <Face initials="AK" tone="bg-accent-subtle text-accent-text" />
          <span className="flex flex-col">
            <span className="font-semibold">Aisha Khan</span>
            <span className="text-muted-foreground">@aisha</span>
          </span>
        </span>
        <span className="mt-2 flex flex-col gap-1.5">
          <Bar w="w-40" />
          <Bar w="w-28" />
        </span>
      </Float>
    </>
  ),
  tooltip: () => (
    <>
      <span className="absolute start-12 top-18 flex size-8 items-center justify-center rounded-control border border-input bg-surface">
        <CopyIcon />
      </span>
      <span
        className={`${anim} absolute start-6 top-8 rounded-badge bg-foreground px-2 py-1 text-primary-foreground text-xs thumb-on:-translate-y-0.5`}
      >
        Copy link
        <span className="absolute start-1/2 -bottom-1 size-2 -translate-x-1/2 rotate-45 bg-foreground" />
      </span>
      <Pointer className="start-[4.5rem] top-[5.5rem]" />
    </>
  ),
  "dropdown-menu": () => (
    <>
      <div className="absolute start-6 top-4">
        <Btn variant="outline">
          Options <ChevronDown className="size-3" />
        </Btn>
      </div>
      <Float className="start-6 top-14 w-40 p-1 text-xs">
        <MenuRows rows={["Rename", "Duplicate", "Move to", "Delete"]} />
      </Float>
    </>
  ),
  "context-menu": () => (
    <>
      <Page />
      <Float className="start-14 top-9 w-40 p-1 text-xs">
        <MenuRows rows={["Copy", "Paste", "Rename", "Delete"]} from={1} />
      </Float>
      <Pointer className="start-12 top-7" />
    </>
  ),
};

export const navigation: Record<string, () => ReactNode> = {
  tabs: () => (
    <Panel className="start-4 top-5 -end-8 -bottom-6">
      <span className="relative flex h-9 items-center gap-5 border-border border-b px-3.5 font-medium text-xs">
        <span>Overview</span>
        <span className="text-muted-foreground">Activity</span>
        <span className="text-muted-foreground">Settings</span>
        <span
          className={`${anim} absolute start-3.5 -bottom-px h-0.5 w-13 rounded-full bg-foreground thumb-on:start-[5.6rem]`}
        />
      </span>
      <span className="relative block h-20">
        <span
          className={`${anim} absolute inset-3.5 flex flex-col gap-2 thumb-on:-translate-x-3 thumb-on:opacity-0`}
        >
          <Bar w="w-24" strong />
          <Bar w="w-40" />
          <Bar w="w-32" />
        </span>
        <span
          className={`${later} absolute inset-3.5 flex translate-x-3 flex-col gap-2 opacity-0 thumb-on:translate-x-0 thumb-on:opacity-100`}
        >
          {["bg-accent-subtle", "bg-info-subtle", "bg-success-subtle"].map((tone) => (
            <span key={tone} className="flex items-center gap-2">
              <span className={`size-4 rounded-full ${tone}`} />
              <Bar w="w-32" />
            </span>
          ))}
        </span>
      </span>
    </Panel>
  ),
  breadcrumb: () => (
    <span className="absolute start-6 top-16 flex items-center gap-1.5 text-xs">
      <span className="text-muted-foreground">Docs</span>
      <ChevronRight className="size-3 text-muted-foreground" />
      <span
        className={`${anim} text-muted-foreground underline-offset-4 thumb-on:text-foreground thumb-on:underline`}
      >
        Components
      </span>
      <ChevronRight className="size-3 text-muted-foreground" />
      <span className="font-medium">Button</span>
    </span>
  ),
  pagination: () => (
    <span className="absolute start-5 top-16 flex items-center gap-1 text-xs tabular-nums">
      <span className="flex size-7 items-center justify-center text-muted-foreground">
        <ChevronRight className="rotate-180 rtl:rotate-0" />
      </span>
      {["1", "2", "3", "4"].map((page) => (
        <span
          key={page}
          className={`${anim} flex size-7 items-center justify-center rounded-control border ${page === "3" ? "border-input bg-surface font-medium thumb-on:border-transparent thumb-on:bg-transparent thumb-on:font-normal" : "border-transparent"} ${page === "4" ? "thumb-on:border-input thumb-on:bg-surface thumb-on:font-medium" : ""}`}
        >
          {page}
        </span>
      ))}
      <span className="px-1 text-muted-foreground">…</span>
      <span className="flex size-7 items-center justify-center">12</span>
    </span>
  ),
  "navigation-menu": () => (
    <>
      <span className="absolute start-5 top-4 flex gap-4 font-medium text-xs">
        <span className="flex items-center gap-1">
          Products <ChevronDown className="size-3" />
        </span>
        <span className="text-muted-foreground">Docs</span>
        <span className="text-muted-foreground">Pricing</span>
      </span>
      <Float className="start-4 top-11 -end-6 grid grid-cols-2 gap-1 p-1.5 text-xs">
        {["Components", "Blocks", "Themes", "Studio"].map((item, index) => (
          <span
            key={item}
            className={`${anim} flex flex-col gap-1 rounded-badge p-2 ${index === 0 ? "bg-muted thumb-on:bg-transparent" : ""} ${index === 2 ? "thumb-on:bg-muted" : ""}`}
          >
            <span className="font-medium">{item}</span>
            <Bar w="w-16" />
          </span>
        ))}
      </Float>
    </>
  ),
  menubar: () => (
    <>
      <span className="absolute inset-x-4 top-4 flex h-8 items-center gap-1 rounded-control border border-border bg-surface px-1 text-xs">
        <span className="rounded-badge bg-muted px-2 py-1">File</span>
        <span className="px-2 py-1">Edit</span>
        <span className="px-2 py-1">View</span>
      </span>
      <Float className="start-4 top-13 w-40 p-1 text-xs">
        <MenuRows rows={["New file", "Open…", "Save", "Export"]} />
      </Float>
    </>
  ),
  sidebar: () => (
    <Panel className="start-4 top-4 -bottom-6 w-40 rounded-e-none bg-sidebar p-2 text-xs">
      <span className="flex items-center gap-2 px-2 py-1.5 font-semibold">
        <span className="size-4 rounded-badge bg-foreground" />
        Acme
      </span>
      <span className="relative mt-1 flex flex-col">
        <span
          className={`${anim} absolute inset-x-0 top-0 h-7 rounded-badge bg-nav-active thumb-on:translate-y-7`}
        />
        {["Dashboard", "Projects", "Customers", "Settings"].map((item) => (
          <span key={item} className="relative flex h-7 items-center gap-2 px-2">
            <span className="size-3 rounded-xs border border-muted-foreground" />
            {item}
          </span>
        ))}
      </span>
    </Panel>
  ),
  "command-palette": () => (
    <Float className="start-5 top-4 -end-8 -bottom-8 text-xs">
      <span className="flex h-9 items-center gap-2 border-border border-b px-3">
        <SearchIcon className="text-muted-foreground" />
        <span className={`${anim} inline-block w-0 overflow-hidden whitespace-nowrap thumb-on:w-8`}>
          date
        </span>
        <span className="h-3.5 w-px bg-foreground" />
      </span>
      <span className="block p-1">
        <span className="block px-2 py-1 font-mono text-[0.625rem] text-muted-foreground">
          Components
        </span>
        <span className="relative flex flex-col">
          <span
            className={`${later} absolute inset-x-0 top-0 h-7 rounded-badge bg-muted thumb-on:translate-y-7`}
          />
          {["Date picker", "Date range picker", "Calendar"].map((item) => (
            <span key={item} className="relative flex h-7 items-center gap-2 px-2">
              <span className="flex size-4 items-center justify-center rounded-xs border border-border font-mono text-[0.5625rem]">
                C
              </span>
              {item}
            </span>
          ))}
        </span>
      </span>
    </Float>
  ),
  stepper: () => (
    <span className="absolute inset-x-5 top-14 flex items-center gap-2 text-xs">
      <span className="flex size-6 items-center justify-center rounded-full bg-foreground text-primary-foreground">
        <CheckIcon className="size-3" />
      </span>
      <span className="h-px flex-1 bg-foreground" />
      <span
        className={`${anim} flex size-6 items-center justify-center rounded-full border-2 border-foreground bg-surface font-medium thumb-on:bg-foreground thumb-on:text-primary-foreground`}
      >
        <Swap a="2" b={<CheckIcon className="size-3" />} />
      </span>
      <span className={`${later} h-px flex-1 bg-border thumb-on:bg-foreground`} />
      <span
        className={`${later} flex size-6 items-center justify-center rounded-full border border-input bg-surface text-muted-foreground thumb-on:border-2 thumb-on:border-foreground thumb-on:text-foreground`}
      >
        3
      </span>
    </span>
  ),
  toolbar: () => (
    <span className="absolute start-5 top-14 flex items-center gap-1 rounded-control border border-border bg-surface p-1 text-xs">
      {["B", "I", "U"].map((letter, index) => (
        <span
          key={letter}
          className={`${anim} flex size-7 items-center justify-center rounded-badge ${index === 0 ? "shadow-focus-ring thumb-on:shadow-none" : ""} ${index === 1 ? "italic thumb-on:shadow-focus-ring" : ""} ${index === 2 ? "underline" : ""}`}
        >
          {letter}
        </span>
      ))}
      <span className="mx-1 h-5 w-px bg-border" />
      <Btn variant="ghost" className="h-7 px-2">
        Share
      </Btn>
    </span>
  ),
};

export const dataDisplay: Record<string, () => ReactNode> = {
  avatar: () => (
    <Panel className="start-5 top-11 -end-6 flex items-center gap-3 p-3">
      <span className="flex">
        <span className="relative">
          <Face initials="AK" tone="bg-accent-subtle text-accent-text" className="size-8" />
          <span className="absolute -end-0.5 -bottom-0.5 size-2.5 rounded-full border-2 border-surface bg-success" />
        </span>
        <Face initials="RS" tone="bg-info-subtle text-info-text" className="-ms-2 size-8" />
        <Face initials="DM" tone="bg-success-subtle text-success-text" className="-ms-2 size-8" />
        <Face
          initials="PN"
          tone="bg-warning-subtle text-warning-text"
          className={`${anim} -ms-2 size-8 -translate-x-2 scale-75 opacity-0 thumb-on:translate-x-0 thumb-on:scale-100 thumb-on:opacity-100`}
        />
      </span>
      <span className="text-muted-foreground text-xs">
        <Swap a="3 editing" b="4 editing" />
      </span>
    </Panel>
  ),
  badge: () => (
    <span className="absolute start-6 top-16 flex gap-1.5 text-[0.6875rem]">
      <span className="rounded-full bg-foreground px-2 py-0.5 text-primary-foreground">New</span>
      <span className="rounded-full bg-accent-subtle px-2 py-0.5 text-accent-text">Beta</span>
      <span
        className={`${anim} rounded-full border border-input px-2 py-0.5 thumb-on:border-transparent thumb-on:bg-success-subtle thumb-on:text-success-text`}
      >
        <Swap a="Draft" b="Live" />
      </span>
    </span>
  ),
  item: () => (
    <Panel className="start-4 top-6 -end-6 text-xs">
      {[
        {
          initials: "AK",
          tone: "bg-accent-subtle text-accent-text",
          name: "Aisha Khan",
          text: "Owner",
        },
        {
          initials: "RS",
          tone: "bg-info-subtle text-info-text",
          name: "Rahul Shah",
          text: "Editor",
        },
      ].map((row, index) => (
        <span
          key={row.name}
          className={`${anim} flex items-center gap-2.5 px-3 py-2.5 ${index === 0 ? "border-border border-b" : "thumb-on:bg-muted"}`}
        >
          <Face initials={row.initials} tone={row.tone} />
          <span className="flex flex-1 flex-col">
            <span className="font-medium">{row.name}</span>
            <span className="text-muted-foreground">{row.text}</span>
          </span>
          <ChevronRight className="text-muted-foreground" />
        </span>
      ))}
    </Panel>
  ),
  icon: () => (
    <Panel className="start-5 top-11 -end-6 flex items-center gap-1 p-2">
      {[SearchIcon, FolderIcon, FileIcon, CopyIcon, AlertIcon].map((Glyph, index) => (
        <span
          key={index}
          className={`${index === 2 ? anim : ""} flex size-9 items-center justify-center rounded-control text-muted-foreground ${index === 2 ? "thumb-on:bg-accent-subtle thumb-on:text-accent-text" : ""}`}
        >
          <Glyph className="size-4.5" />
        </span>
      ))}
    </Panel>
  ),
  illustration: () => (
    <span className="absolute start-1/2 top-7 -translate-x-1/2">
      <svg
        viewBox="0 0 120 96"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="h-24 w-30"
      >
        <rect
          x="14"
          y="30"
          width="76"
          height="54"
          rx="8"
          className="fill-surface stroke-foreground"
          strokeWidth="2"
        />
        <path d="M14 42h76" className="stroke-foreground" strokeWidth="2" />
        <path d="M26 56h40M26 66h28" className="stroke-faint-foreground" strokeWidth="2" />
        <g className={`${anim} thumb-on:-translate-y-1.5`}>
          <circle
            cx="92"
            cy="30"
            r="14"
            className="fill-accent stroke-foreground"
            strokeWidth="2"
          />
          <path d="m86 30 4 4 8-8" className="stroke-accent-foreground" strokeWidth="2.5" />
        </g>
      </svg>
    </span>
  ),
  kbd: () => (
    <span className="absolute start-6 top-15 flex items-center gap-2 text-muted-foreground text-xs">
      Search
      {["⌘", "K"].map((key, index) => (
        <kbd
          key={key}
          className={`${index === 0 ? anim : later} flex h-7 min-w-7 items-center justify-center rounded-badge border border-input border-b-2 bg-surface px-1.5 font-mono text-foreground text-xs thumb-on:translate-y-0.5 thumb-on:border-b`}
        >
          {key}
        </kbd>
      ))}
    </span>
  ),
  chart: () => (
    <Panel className="start-5 top-5 -end-6 -bottom-6 flex flex-col gap-2 p-3">
      <span className="text-[0.6875rem] text-muted-foreground">Revenue</span>
      <span className="font-semibold text-lg tabular-nums">$52,480</span>
      <span className="flex h-14 items-end gap-1">
        {[30, 42, 38, 55, 48, 62, 70, 66, 82].map((height, i) => (
          <span
            key={height}
            style={{ height: `${height}%` }}
            className={`${anim} w-3 rounded-t-xs ${i === 8 ? "bg-(--chart-1)" : "bg-(--chart-1)/30 thumb-on:bg-(--chart-1)/50"}`}
          />
        ))}
      </span>
    </Panel>
  ),
  "data-table": () => (
    <Panel className="start-4 top-4 -end-12 -bottom-6 overflow-hidden text-xs">
      <span className="flex h-8 items-center gap-2 border-border border-b px-3">
        <span className="h-5 w-24 rounded-badge border border-border" />
        <span className="h-5 rounded-full border border-input border-dashed px-2 leading-5 text-muted-foreground">
          + Status
        </span>
      </span>
      {[
        { name: "Meera Iyer", mrr: "$4,810", ticks: true },
        { name: "Priya Nair", mrr: "$3,150" },
        { name: "Ananya Rao", mrr: "$1,240" },
      ].map((row) => (
        <span
          key={row.name}
          className={`${anim} flex h-9 items-center gap-3 border-border border-b px-3 ${row.ticks ? "thumb-on:bg-accent-subtle" : ""}`}
        >
          <Box ticks={row.ticks} />
          <span className="w-24 font-medium">{row.name}</span>
          <span className="ms-auto font-mono tabular-nums">{row.mrr}</span>
        </span>
      ))}
    </Panel>
  ),
  table: () => (
    <Panel className="start-4 top-4 -end-12 -bottom-6 overflow-hidden text-xs">
      <span className="flex h-8 items-center gap-3 border-border border-b bg-background-sunken px-3 font-medium text-muted-foreground">
        <Box />
        <span className="w-24">Customer</span>
        Status
      </span>
      {[
        { name: "Acme Inc", status: "Paid", tone: "bg-success-subtle text-success-text" },
        {
          name: "Saffron Cafe",
          status: "Due",
          tone: "bg-warning-subtle text-warning-text",
          ticks: true,
        },
      ].map((row) => (
        <span
          key={row.name}
          className={`${anim} flex h-9 items-center gap-3 border-border border-b px-3 ${row.ticks ? "thumb-on:bg-muted" : ""}`}
        >
          <Box ticks={row.ticks} />
          <span className="w-24 font-medium">{row.name}</span>
          <span className={`rounded-full px-2 py-0.5 text-[0.6875rem] ${row.tone}`}>
            {row.status}
          </span>
        </span>
      ))}
      <span className="flex h-9 items-center gap-3 px-3">
        <Box />
        <Bar w="w-20" className="me-4" />
        <span className="h-4 w-10 rounded-full bg-muted" />
      </span>
    </Panel>
  ),
  "tree-view": () => (
    <span className="absolute start-6 top-6 flex flex-col text-xs">
      <span className="flex h-7 items-center gap-1.5">
        <ChevronDown className="size-3 text-muted-foreground" />
        <FolderIcon className="text-muted-foreground" />
        src
      </span>
      <span className="flex h-7 items-center gap-1.5 ps-4">
        <ChevronDown
          className={`${anim} size-3 -rotate-90 text-muted-foreground rtl:rotate-90 thumb-on:rotate-0`}
        />
        <FolderIcon className="text-muted-foreground" />
        components
      </span>
      <span
        className={`${anim} grid grid-rows-[0fr] opacity-0 thumb-on:grid-rows-[1fr] thumb-on:opacity-100`}
      >
        <span className="overflow-hidden">
          {["button.tsx", "dialog.tsx"].map((file) => (
            <span key={file} className="flex h-7 items-center gap-1.5 ps-12">
              <FileIcon className="text-muted-foreground" />
              {file}
            </span>
          ))}
        </span>
      </span>
      <span className="flex h-7 items-center gap-1.5 ps-4">
        <ChevronDown className="size-3 -rotate-90 text-muted-foreground rtl:rotate-90" />
        <FolderIcon className="text-muted-foreground" />
        lib
      </span>
    </span>
  ),
  carousel: () => (
    <span className="absolute inset-x-0 top-6 flex flex-col items-center gap-3">
      <span className="flex w-full overflow-hidden ps-6">
        <span
          className={`${anim} flex gap-2 thumb-on:-translate-x-[7.5rem] rtl:thumb-on:translate-x-[7.5rem]`}
        >
          {["bg-accent-subtle", "bg-info-subtle", "bg-success-subtle", "bg-warning-subtle"].map(
            (tone) => (
              <span key={tone} className={`h-20 w-28 shrink-0 rounded-card ${tone}`} />
            ),
          )}
        </span>
      </span>
      <span className="flex gap-1.5">
        <span
          className={`${anim} h-1.5 w-4 rounded-full bg-foreground thumb-on:w-1.5 thumb-on:bg-border`}
        />
        <span
          className={`${anim} size-1.5 rounded-full bg-border thumb-on:w-4 thumb-on:bg-foreground`}
        />
        <span className="size-1.5 rounded-full bg-border" />
      </span>
    </span>
  ),
  "code-block": () => (
    <span className="absolute start-4 top-5 -end-8 overflow-hidden rounded-lg bg-code-surface font-mono text-[0.6875rem] text-code-text">
      <span className="flex h-8 items-center justify-between border-code-text/10 border-b ps-3 pe-10 text-code-comment">
        <span className="flex items-center gap-1.5">
          <FileIcon />
          save.tsx
        </span>
        <Swap
          a={<CopyIcon />}
          b={
            <span className="flex items-center gap-1 text-code-text">
              <CheckIcon className="text-code-success" />
              Copied
            </span>
          }
        />
      </span>
      <span className="flex flex-col py-2 leading-5">
        <span className="px-3">
          <span className="text-code-keyword">import</span> {"{ Button }"}{" "}
          <span className="text-code-keyword">from</span>{" "}
          <span className="text-code-string">"@/ui"</span>
        </span>
        <span className="px-3">&nbsp;</span>
        <span className="px-3">
          <span className="text-code-keyword">export function</span>{" "}
          <span className="text-code-function">Save</span>() {"{"}
        </span>
        <span className="bg-code-text/10 px-3">
          {"  "}
          <span className="text-code-keyword">return</span> {"<"}
          <span className="text-code-function">Button</span>
          {">"}Save{"</"}
          <span className="text-code-function">Button</span>
          {">"}
        </span>
      </span>
    </span>
  ),
};

export const feedback: Record<string, () => ReactNode> = {
  alert: () => (
    <span className="absolute start-5 -end-4 top-10 flex gap-2.5 rounded-card border border-danger-subtle bg-danger-subtle p-3 text-xs">
      <AlertIcon className="mt-px text-danger-text" />
      <span className="flex flex-1 flex-col gap-1">
        <span className="font-semibold text-danger-text">Couldn't save changes</span>
        <span className="text-foreground">The connection dropped. Try again.</span>
        <Btn
          variant="outline"
          className={`${anim} mt-1.5 h-7 self-start px-2.5 thumb-on:shadow-focus-ring`}
        >
          Try again
        </Btn>
      </span>
    </span>
  ),
  toast: () => (
    <>
      <Panel className="-start-6 top-5 end-4 -bottom-8 flex flex-col gap-2 p-3.5 ps-10">
        <Bar w="w-24" strong />
        <Bar w="w-40" />
        <Bar w="w-32" />
      </Panel>
      <Float
        className={`${anim} end-6 bottom-4 flex w-48 items-center gap-2.5 overflow-hidden p-3 text-xs thumb-on:-translate-y-1.5`}
      >
        <span className="flex size-5 items-center justify-center rounded-full bg-success-subtle text-success-text">
          <CheckIcon className="size-3" />
        </span>
        <span className="flex flex-col">
          <span className="font-semibold">Theme published</span>
          <span className="text-muted-foreground">Version 1.4.0 is live.</span>
        </span>
        <span className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-success opacity-50 transition-transform duration-(--duration-trace) ease-linear motion-reduce:transition-none rtl:origin-right thumb-on:scale-x-0" />
      </Float>
    </>
  ),
  progress: () => (
    <span className="absolute inset-x-6 top-14 flex flex-col gap-2 text-xs">
      <span className="flex justify-between">
        <span>Uploading logo.svg</span>
        <span className="text-muted-foreground tabular-nums">
          <Swap a="64%" b="100%" />
        </span>
      </span>
      <span className="h-1.5 overflow-hidden rounded-full bg-track">
        <span
          className={`${anim} block h-full w-[64%] rounded-full bg-foreground thumb-on:w-full`}
        />
      </span>
    </span>
  ),
  meter: () => (
    <span className="absolute inset-x-6 top-13 flex flex-col gap-2 text-xs">
      <span className="flex justify-between">
        <span className="font-medium">Storage</span>
        <span className="text-muted-foreground tabular-nums">
          <Swap a="6.4 of 10 GB" b="8.6 of 10 GB" />
        </span>
      </span>
      <span className="h-2 overflow-hidden rounded-full bg-track">
        <span
          className={`${anim} block h-full w-[64%] rounded-full bg-success thumb-on:w-[86%] thumb-on:bg-warning`}
        />
      </span>
      <span className="text-muted-foreground">
        <Swap a="Plenty left" b="Running low" />
      </span>
    </span>
  ),
  spinner: () => (
    <span className="absolute start-6 top-15 flex items-center gap-2 text-xs">
      <span className="size-4 rounded-full border-2 border-track border-t-foreground motion-safe:thumb-on:animate-spin" />
      <span className="text-muted-foreground">Saving changes…</span>
    </span>
  ),
  skeleton: () => (
    <Panel className="start-4 top-6 -end-6 flex items-center gap-3 p-3.5">
      <span className="relative size-9 shrink-0">
        <span className={`${anim} absolute inset-0 rounded-full bg-skeleton thumb-on:opacity-0`} />
        <Face
          initials="AK"
          tone="bg-accent-subtle text-accent-text"
          className={`${later} absolute inset-0 size-9 opacity-0 thumb-on:opacity-100`}
        />
      </span>
      <span className="relative flex flex-1 flex-col gap-2">
        <span className={`${anim} flex flex-col gap-2 thumb-on:opacity-0`}>
          <span className="h-2.5 w-28 rounded-full bg-skeleton" />
          <span className="h-2 w-40 rounded-full bg-skeleton" />
        </span>
        <span
          className={`${later} absolute inset-0 flex flex-col gap-0.5 text-xs opacity-0 thumb-on:opacity-100`}
        >
          <span className="font-medium">Aisha Khan</span>
          <span className="text-muted-foreground">Joined in March</span>
        </span>
      </span>
    </Panel>
  ),
  "empty-state": () => (
    <span className="absolute inset-x-0 top-6 flex flex-col items-center gap-1.5 text-center text-xs">
      <span
        className={`${anim} flex size-9 items-center justify-center rounded-full bg-muted text-muted-foreground thumb-on:-translate-y-0.5`}
      >
        <FolderIcon />
      </span>
      <span className="mt-1 font-semibold">No projects yet</span>
      <span className="text-muted-foreground">Create one to get started.</span>
      <Btn className={`${anim} mt-1.5 h-7 px-2.5 thumb-on:shadow-focus-ring`}>New project</Btn>
    </span>
  ),
};

export const layout: Record<string, () => ReactNode> = {
  card: () => (
    <Panel
      className={`${anim} start-5 top-5 -end-4 -bottom-6 flex flex-col gap-1.5 p-3.5 text-xs thumb-on:-translate-y-0.5 thumb-on:shadow-overlay`}
    >
      <span className="font-semibold text-sm">Starter plan</span>
      <span className="text-muted-foreground">For side projects and small teams.</span>
      <span className="mt-1.5 font-semibold text-lg">
        $12<span className="font-normal text-muted-foreground text-xs"> / month</span>
      </span>
      <Btn className="mt-1 self-start">Choose plan</Btn>
    </Panel>
  ),
  accordion: () => (
    <Panel className="start-4 top-4 -end-6 text-xs">
      <span className="flex h-9 items-center justify-between border-border border-b px-3 pe-8">
        <Bar w="w-28" />
        <ChevronDown className="text-muted-foreground" />
      </span>
      <span className="flex h-9 items-center justify-between px-3 pe-8 font-medium">
        Can I change the theme later?
        <ChevronDown className={`${anim} thumb-on:rotate-180`} />
      </span>
      <span
        className={`${anim} grid grid-rows-[0fr] opacity-0 thumb-on:grid-rows-[1fr] thumb-on:opacity-100`}
      >
        <span className="overflow-hidden px-3 pe-8 text-muted-foreground">
          <span className="block pb-2.5">Yes. Set a new accent and every colour follows.</span>
        </span>
      </span>
      <span className="flex h-9 items-center justify-between border-border border-t px-3 pe-8">
        <Bar w="w-24" />
        <ChevronDown className="text-muted-foreground" />
      </span>
    </Panel>
  ),
  collapsible: () => (
    <span className="absolute start-5 -end-4 top-6 flex flex-col gap-1.5 text-xs">
      <span className="flex items-center justify-between rounded-control border border-border bg-surface px-3 py-2 font-medium">
        3 starred repositories
        <ChevronDown className={`${anim} thumb-on:rotate-180`} />
      </span>
      <span className="rounded-control border border-border bg-surface px-3 py-2 font-mono">
        kolam/ui
      </span>
      <span
        className={`${anim} grid grid-rows-[0fr] opacity-0 thumb-on:grid-rows-[1fr] thumb-on:opacity-100`}
      >
        <span className="flex flex-col gap-1.5 overflow-hidden">
          <span className="rounded-control border border-border bg-surface px-3 py-2 font-mono">
            kolam/cli
          </span>
          <span className="rounded-control border border-border bg-surface px-3 py-2 font-mono">
            kolam/studio
          </span>
        </span>
      </span>
    </span>
  ),
  separator: () => (
    <span className="absolute inset-x-6 top-12 flex flex-col gap-3 text-xs">
      <Btn variant="outline" className="w-full">
        Continue with GitHub
      </Btn>
      <span className="flex items-center gap-2 text-muted-foreground">
        <span
          className={`${anim} h-px flex-1 origin-right bg-border thumb-on:bg-input-hover rtl:origin-left`}
        />
        or
        <span
          className={`${anim} h-px flex-1 origin-left bg-border thumb-on:bg-input-hover rtl:origin-right`}
        />
      </span>
      <Bar w="w-full" className="h-8 rounded-control bg-muted" />
    </span>
  ),
  "aspect-ratio": () => (
    <span className="absolute start-6 top-6 flex flex-col gap-1.5 text-xs">
      <span
        className={`${anim} flex h-24 w-[10.65rem] items-end rounded-card bg-linear-to-br from-accent-subtle to-info-subtle p-2 thumb-on:w-32`}
      >
        <span className="rounded-badge bg-surface px-1.5 py-0.5 font-mono text-[0.625rem]">
          <Swap a="16 : 9" b="4 : 3" />
        </span>
      </span>
    </span>
  ),
  "scroll-area": () => (
    <Panel className="start-5 top-4 -end-4 -bottom-6 overflow-hidden text-xs">
      <span className={`${anim} flex flex-col thumb-on:-translate-y-12`}>
        {["Accordion", "Alert", "Avatar", "Badge", "Button", "Calendar", "Card", "Checkbox"].map(
          (item) => (
            <span key={item} className="flex h-6 items-center px-3">
              {item}
            </span>
          ),
        )}
      </span>
      <span className="absolute end-1 top-1.5 bottom-1.5 w-1.5 rounded-full">
        <span
          className={`${anim} block h-10 rounded-full bg-scrollbar-thumb thumb-on:translate-y-8`}
        />
      </span>
    </Panel>
  ),
  resizable: () => (
    <Panel className="start-4 top-4 -end-6 -bottom-6 flex overflow-hidden">
      <span className={`${anim} flex w-24 shrink-0 flex-col gap-2 bg-sidebar p-3 thumb-on:w-32`}>
        <Bar w="w-14" strong />
        <Bar w="w-16" />
        <Bar w="w-12" />
      </span>
      <span className="relative flex w-px items-center justify-center bg-border">
        <span className="absolute flex h-5 w-2.5 items-center justify-center rounded-xs border border-border bg-surface text-muted-foreground">
          <GripIcon className="size-2.5" />
        </span>
      </span>
      <span className="flex flex-1 flex-col gap-2 p-3">
        <Bar w="w-20" strong />
        <Bar w="w-32" />
      </span>
    </Panel>
  ),
  sortable: () => (
    <span className="absolute start-5 -end-4 top-6 flex flex-col gap-1.5 text-xs">
      {["Write the brief", "Review designs", "Ship it"].map((task, index) => (
        <span
          key={task}
          className={`${anim} flex items-center gap-2 rounded-control border border-border bg-surface px-2.5 py-2 ${index === 1 ? "thumb-on:-translate-y-[2.375rem] thumb-on:shadow-overlay" : ""} ${index === 0 ? "thumb-on:translate-y-[2.375rem]" : ""}`}
        >
          <GripIcon className="text-muted-foreground" />
          {task}
        </span>
      ))}
    </span>
  ),
  direction: () => (
    <span className="absolute inset-x-6 top-8 flex flex-col gap-2.5 text-xs">
      <span className="flex items-center justify-between">
        <span className="font-mono text-[0.625rem] text-muted-foreground">
          <Swap a="dir=ltr" b="dir=rtl" />
        </span>
        <span className="rounded-full bg-muted px-2 py-0.5 text-[0.625rem]">العربية · English</span>
      </span>
      <span className={`${anim} flex flex-col gap-2 thumb-on:items-end`}>
        <Bar w="w-28" strong />
        <Bar w="w-40" />
        <Bar w="w-32" />
      </span>
    </span>
  ),
  typography: () => (
    <span className="absolute inset-x-6 top-6 flex flex-col gap-1.5">
      <span className="font-semibold text-xl tracking-tight">The art of kolam</span>
      <span className="text-muted-foreground text-xs leading-relaxed">
        Drawn at dawn with rice flour, one line loops around a grid of dots.
      </span>
      <span
        className={`${anim} self-start text-accent-text text-xs underline-offset-4 thumb-on:underline`}
      >
        Read more
      </span>
    </span>
  ),
  "theme-provider": () => (
    <span className="absolute inset-x-5 top-6 grid h-24 grid-cols-2 overflow-hidden rounded-card border border-border text-xs">
      <span className="flex flex-col gap-2 bg-surface p-3">
        <span className="font-medium">Light</span>
        <Bar w="w-16" />
        <Btn className="h-6 self-start px-2">Save</Btn>
      </span>
      <span
        data-mode="dark"
        className={`${anim} flex flex-col gap-2 bg-surface p-3 text-foreground thumb-on:-ms-8`}
      >
        <span className="font-medium">Dark</span>
        <Bar w="w-16" />
        <Btn className="h-6 self-start px-2">Save</Btn>
      </span>
    </span>
  ),
};

/** A thumbnail for any item without its own drawing: a quiet window. */
export const fallback = () => (
  <Panel className="start-5 top-5 -end-8 -bottom-8 flex flex-col gap-2 p-3.5">
    <span className="flex items-center gap-2">
      <MoreIcon className="text-muted-foreground" />
      <Bar w="w-20" strong />
    </span>
    <Bar w="w-36" />
    <Bar w="w-28" />
  </Panel>
);
