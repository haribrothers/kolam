"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@internal/ui/components/accordion";
import { Button } from "@internal/ui/components/button";
import { Checkbox } from "@internal/ui/components/checkbox";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@internal/ui/components/dialog";
import { DropdownMenu, DropdownMenuItem } from "@internal/ui/components/dropdown-menu";
import { InputOtp } from "@internal/ui/components/input-otp";
import { Popover, PopoverContent, PopoverTrigger } from "@internal/ui/components/popover";
import { SegmentedControl } from "@internal/ui/components/segmented-control";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@internal/ui/components/sheet";
import { Switch } from "@internal/ui/components/switch";
import { Tabs, TabsList, TabsTab } from "@internal/ui/components/tabs";
import { Toaster, toast } from "@internal/ui/components/toast";
import { focusRing, touchTarget } from "@internal/ui/system/control";
import Link from "next/link";
import { type ReactNode, useState } from "react";
import { InlineCode } from "@/components/site-pages/page-heading";
import type { ComponentMomentRow } from "@/lib/motion-docs";

/** A moment's demo: a component that reads it, with the moment set so the difference shows. */
interface MomentDemo {
  /** The value the demo sets, as a project would write it. */
  value: string;
  demo: ReactNode;
}

function SampleDialog({ className }: { className: string }) {
  return (
    <Dialog size="sm">
      <DialogTrigger variant="outline" size="sm">
        Open dialog
      </DialogTrigger>
      <DialogContent className={className}>
        <DialogHeader>
          <DialogTitle>Publish theme?</DialogTitle>
          <DialogDescription>Everyone in the project gets the new colours.</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose>Close</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const ranges = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
];

function RangeDemo() {
  const [range, setRange] = useState("day");
  return (
    <div className="[--indicator-duration:var(--duration-slower)]">
      <SegmentedControl
        size="sm"
        aria-label="Range"
        options={ranges}
        value={range}
        onValueChange={setRange}
      />
    </div>
  );
}

/** The demo of each moment, by token name. Each uses the real component. */
export const momentDemos: Readonly<Record<string, MomentDemo>> = {
  "dialog-enter-scale": {
    value: "0.8",
    demo: <SampleDialog className="[--dialog-enter-scale:0.8]" />,
  },
  "dialog-enter-y": {
    value: "24px",
    demo: <SampleDialog className="[--dialog-enter-scale:1] [--dialog-enter-y:24px]" />,
  },
  "overlay-enter-scale": {
    value: "0.6",
    demo: (
      <Popover>
        <PopoverTrigger variant="outline" size="sm">
          Open popover
        </PopoverTrigger>
        <PopoverContent aria-label="Share" className="[--overlay-enter-scale:0.6]">
          Anyone with the link can view
        </PopoverContent>
      </Popover>
    ),
  },
  "overlay-enter-y": {
    value: "24px",
    demo: (
      <DropdownMenu
        trigger={
          <Button variant="outline" size="sm">
            Open menu
          </Button>
        }
        className="[--overlay-enter-y:24px]"
      >
        <DropdownMenuItem>Rename</DropdownMenuItem>
        <DropdownMenuItem>Duplicate</DropdownMenuItem>
      </DropdownMenu>
    ),
  },
  "sheet-enter-distance": {
    value: "20%",
    demo: (
      <Sheet size="sm">
        <SheetTrigger variant="outline" size="sm">
          Open sheet
        </SheetTrigger>
        <SheetContent className="[--sheet-enter-distance:20%]">
          <SheetHeader>
            <SheetTitle>Filters</SheetTitle>
            <SheetDescription>Choose which invoices to show.</SheetDescription>
          </SheetHeader>
        </SheetContent>
      </Sheet>
    ),
  },
  "toast-enter-y": {
    value: "48px",
    demo: (
      <Button variant="outline" size="sm" onClick={() => toast.success({ title: "Changes saved" })}>
        Save changes
      </Button>
    ),
  },
  "press-scale": {
    value: "0.9",
    demo: (
      <Button size="sm" className="[--press-scale:0.9]">
        Press and hold
      </Button>
    ),
  },
  "indicator-duration": { value: "var(--duration-slower)", demo: <RangeDemo /> },
  "indicator-ease": {
    value: "var(--ease-in-out)",
    demo: (
      <Tabs
        defaultValue="overview"
        className="[--indicator-duration:var(--duration-slower)] [--indicator-ease:var(--ease-in-out)]"
      >
        <TabsList aria-label="Project">
          <TabsTab value="overview">Overview</TabsTab>
          <TabsTab value="activity">Activity</TabsTab>
        </TabsList>
      </Tabs>
    ),
  },
  "expand-duration": {
    value: "var(--duration-slower)",
    demo: (
      <Accordion type="single" className="w-full [--expand-duration:var(--duration-slower)]">
        <AccordionItem value="figma">
          <AccordionTrigger>Do I need Figma?</AccordionTrigger>
          <AccordionContent>No. The Figma kit is optional.</AccordionContent>
        </AccordionItem>
      </Accordion>
    ),
  },
  "check-draw-duration": {
    value: "var(--duration-slower)",
    demo: (
      <div className="[--check-draw-duration:var(--duration-slower)]">
        <Checkbox label="Weekly digest" />
      </div>
    ),
  },
  "switch-thumb-stretch": {
    value: "1.4",
    demo: (
      <div className="[--switch-thumb-stretch:1.4]">
        <Switch label="Press and hold" />
      </div>
    ),
  },
  "otp-enter-scale": {
    value: "0.4",
    demo: (
      <div className="[--otp-enter-scale:0.4]">
        <InputOtp aria-label="PIN" length={4} />
      </div>
    ),
  },
};

export const componentMomentsId = "component-moments";

const componentLink = `rounded-badge text-foreground underline underline-offset-4 ${focusRing}`;

/**
 * The moments components read from your CSS, each with the components that read it and a small
 * demo that sets it, so the difference can be tried.
 */
export function ComponentMoments({ rows }: { rows: readonly ComponentMomentRow[] }) {
  return (
    <section
      aria-labelledby={componentMomentsId}
      className="mt-8 flex flex-col gap-6"
      data-testid="component-moments"
    >
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between md:gap-10">
        <div className="flex min-w-0 flex-col gap-2">
          <h2
            id={componentMomentsId}
            className="scroll-mt-22 font-semibold text-2xl text-foreground tracking-tight"
          >
            Component moments
          </h2>
          <p className="max-w-3xl text-muted-foreground leading-relaxed">
            Set one of these on <InlineCode>:root</InlineCode> and every component that reads it
            moves your way. Each demo here sets its own, so you can feel the change.{" "}
            <Link href="/docs/motion#motion-moments" prefetch={false} className={componentLink}>
              Read about moments
            </Link>
          </p>
        </div>
        <p
          className="shrink-0 font-mono text-muted-foreground text-sm"
          data-testid="component-moment-count"
        >
          {rows.length} {rows.length === 1 ? "moment" : "moments"}
        </p>
      </div>
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((row) => {
          const example = momentDemos[row.name];
          return (
            <li
              key={row.name}
              data-testid="component-moment"
              data-moment={row.name}
              className="flex flex-col overflow-hidden rounded-card border border-border bg-surface"
            >
              <div
                data-slot="moment-demo"
                className="flex min-h-32 items-center justify-center border-border border-b bg-background-sunken p-4"
              >
                {example?.demo}
              </div>
              <div className="flex flex-1 flex-col gap-2 p-4 text-sm">
                <h3 className="break-words font-medium font-mono text-foreground">{row.token}</h3>
                <p className="text-muted-foreground">{row.usedBy}.</p>
                <p className="font-mono text-muted-foreground text-xs leading-5">
                  <span className="block">Default: {row.value}</span>
                  {example ? <span className="block">Here: {example.value}</span> : null}
                </p>
                <p
                  className="mt-auto flex flex-wrap items-center gap-x-2.5 gap-y-1 pt-1"
                  data-slot="read-by"
                >
                  <span className="text-muted-foreground">Read by</span>
                  {row.components.map(({ name, title }) => (
                    <Link
                      key={name}
                      href={`/docs/components/${name}`}
                      prefetch={false}
                      className={`inline-flex items-center ${componentLink} ${touchTarget}`}
                    >
                      {title}
                    </Link>
                  ))}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
      <Toaster className="[--toast-enter-y:48px]" />
    </section>
  );
}
