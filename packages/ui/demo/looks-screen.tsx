"use client";

import { type ReactNode, useId, useState } from "react";
import { Avatar } from "../src/avatar";
import { Button } from "../src/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "../src/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../src/dialog";
import { DropdownMenu, DropdownMenuItem, DropdownMenuSeparator } from "../src/dropdown-menu";
import { Input } from "../src/input";
import { Select, SelectItem } from "../src/select";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "../src/sheet";
import { Tabs, TabsList, TabsPanel, TabsTab } from "../src/tabs";
import { Textarea } from "../src/textarea";
import { Toast } from "../src/toast";
import { Toolbar, ToolbarButton } from "../src/toolbar";
import { Tooltip } from "../src/tooltip";
import { ChevronDownIcon, MoreIcon } from "./icons";

/** The popups the looks screen can show open. */
export const looksPopups = ["dialog", "menu", "toast", "tooltip", "sheet"] as const;
export type LooksPopup = (typeof looksPopups)[number];

/** The photo on the wide card, with the backdrop hint that suits it. */
export interface LooksPhoto {
  src: string;
  alt: string;
  /** Shown on the photo, such as "Aurora · dark". */
  label: string;
  hint: "dark" | "light" | "busy";
}

const invoices = [
  { id: "INV-1042", customer: "Acme Ltd", date: "2 Dec", amount: "$1,240.00" },
  { id: "INV-1041", customer: "Northwind", date: "28 Nov", amount: "$860.00" },
  { id: "INV-1040", customer: "Globex", date: "21 Nov", amount: "$3,410.00" },
  { id: "INV-1039", customer: "Initech", date: "14 Nov", amount: "$515.00" },
];

const noop = () => {};

// An open sample menu keeps focus guards beside its trigger; inert keeps them, and the
// trigger that never opens anything, out of the tab order.
function ExportMenu({ open, container }: { open: boolean; container: HTMLElement | null }) {
  return (
    <div inert className="contents">
      <DropdownMenu
        open={open}
        onOpenChange={noop}
        modal={false}
        align="end"
        container={container}
        trigger={
          <Button variant="outline" size="sm" endIcon={<ChevronDownIcon />}>
            Export
          </Button>
        }
      >
        <DropdownMenuItem>Download PDF</DropdownMenuItem>
        <DropdownMenuItem>Download CSV</DropdownMenuItem>
        <DropdownMenuItem>Send reminder</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive">Delete invoice</DropdownMenuItem>
      </DropdownMenu>
    </div>
  );
}

function DeleteDialog({ container, short }: { container: HTMLElement; short?: boolean }) {
  return (
    <Dialog open onOpenChange={noop} adaptive="dialog" size="sm" container={container}>
      <DialogContent closeButton={false} className={short ? "max-w-60 gap-3 p-4" : undefined}>
        <DialogHeader>
          <DialogTitle>Delete invoice?</DialogTitle>
          <DialogDescription>
            {short
              ? "You can't undo this."
              : "INV-1042 will be deleted for everyone. You can't undo this."}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="flex-row justify-end">
          <Button variant="outline" size="sm">
            Cancel
          </Button>
          <Button variant="destructive" size="sm">
            Delete
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function InvoiceSheet({ container, short }: { container: HTMLElement; short?: boolean }) {
  return (
    <Sheet open onOpenChange={noop} side="right" container={container}>
      <SheetContent closeButton={!short} className={short ? "max-w-40 gap-2 p-3" : undefined}>
        <SheetHeader className={short ? "p-0" : undefined}>
          <SheetTitle>INV-1042</SheetTitle>
          <SheetDescription>Acme Ltd · due 16 Dec</SheetDescription>
        </SheetHeader>
        <SheetBody className={short ? "p-0" : "flex flex-col gap-4"}>
          <p className="font-semibold text-2xl tabular-nums">{short ? "$1,240" : "$1,240.00"}</p>
          {short ? null : (
            <>
              <dl className="flex flex-col text-sm">
                <div className="flex justify-between border-border border-t py-2.5">
                  <dt>Design retainer</dt>
                  <dd className="tabular-nums">$1,000.00</dd>
                </div>
                <div className="flex justify-between border-border border-t py-2.5">
                  <dt>Hosting</dt>
                  <dd className="tabular-nums">$240.00</dd>
                </div>
              </dl>
              <Textarea aria-label="Note" defaultValue="Thanks for your business." />
            </>
          )}
        </SheetBody>
        {short ? null : (
          <SheetFooter>
            <Button variant="outline" className="flex-1">
              Download
            </Button>
            <Button className="flex-1">Send invoice</Button>
          </SheetFooter>
        )}
      </SheetContent>
    </Sheet>
  );
}

function SentToast({ short }: { short?: boolean }) {
  return (
    <div className={`absolute ${short ? "inset-x-3 bottom-3" : "end-6 bottom-6 w-85"}`}>
      <Toast
        variant="success"
        title={short ? "INV-1042 sent" : "INV-1042 sent to Acme Ltd"}
        action={{ label: "Undo", onClick: noop }}
      />
    </div>
  );
}

function PreviousIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M7 5h2v14H7zM20 5v14L10 12z" />
    </svg>
  );
}

function PauseIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" />
    </svg>
  );
}

function NextIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M15 5h2v14h-2zM4 5v14l10-7z" />
    </svg>
  );
}

export interface LooksScreenProps {
  /** The popup shown open. */
  popup: LooksPopup;
  photo: LooksPhoto;
}

/**
 * The looks showcase's sample screen, built from the components only: an app header marked as
 * chrome, a billing card with a form, an invoices card with tabs and an Export menu, a wide photo
 * card marked with its backdrop hint and a floating player over it, and one popup shown open.
 * Every surface takes its look from the look tokens of the element around it (`data-look`), so
 * the same screen shows any look.
 */
export function LooksScreen({ popup, photo }: LooksScreenProps) {
  const id = useId();
  return (
    <PopupHost>
      {(layer) => (
        <div
          data-slot="looks-screen"
          className="@container relative flex min-h-full flex-col text-foreground text-sm"
        >
          <header
            data-chrome="nearest"
            className="relative flex h-14 shrink-0 items-center gap-6 border-border border-b bg-background px-5 @3xl:px-7"
          >
            <span className="font-bold text-[0.9375rem]">Acme</span>
            <nav aria-label="Sample app" className="flex gap-4.5">
              <span className="font-semibold">Overview</span>
              <span className="text-muted-foreground">Invoices</span>
              <span className="hidden text-muted-foreground @xl:inline">Customers</span>
            </nav>
            <span className="flex-1" />
            <Avatar name="Priya Raman" size="sm" />
          </header>
          <div className="flex flex-col gap-5 p-5 @3xl:p-7">
            <div className="grid items-start gap-5 @4xl:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
              <Card>
                <CardHeader>
                  <CardTitle>Billing address</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor={`${id}-name`} className="font-medium text-sm">
                      Full name
                    </label>
                    <Input id={`${id}-name`} defaultValue="Priya Raman" />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor={`${id}-country`} className="font-medium text-sm">
                      Country
                    </label>
                    <Select id={`${id}-country`} defaultValue="in">
                      <SelectItem value="in">India</SelectItem>
                      <SelectItem value="gb">United Kingdom</SelectItem>
                      <SelectItem value="us">United States</SelectItem>
                    </Select>
                  </div>
                </CardContent>
                <CardFooter className="justify-end">
                  <Button variant="outline">Cancel</Button>
                  <Button>Save</Button>
                </CardFooter>
              </Card>
              <Card>
                <Tabs defaultValue="overview" variant="pill">
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <TabsList aria-label="Invoice views">
                      <TabsTab value="overview">Overview</TabsTab>
                      <TabsTab value="activity">Activity</TabsTab>
                      <TabsTab value="settings">Settings</TabsTab>
                    </TabsList>
                    <ExportMenu open={popup === "menu"} container={layer} />
                  </div>
                  <TabsPanel value="overview" className="flex flex-col gap-3 pt-4">
                    <p className="font-semibold text-[0.9375rem]">Recent invoices</p>
                    <ul aria-label="Recent invoices" className="flex flex-col">
                      {invoices.map((invoice) => (
                        <li
                          key={invoice.id}
                          className="grid grid-cols-[6rem_minmax(0,1fr)_auto] gap-2.5 border-border border-t py-2.5 @2xl:grid-cols-[6.25rem_minmax(0,1fr)_4.5rem_5.5rem]"
                        >
                          <span className="font-mono text-xs leading-5">{invoice.id}</span>
                          <span className="truncate">{invoice.customer}</span>
                          <span className="hidden text-muted-foreground @2xl:inline">
                            {invoice.date}
                          </span>
                          <span className="text-end tabular-nums">{invoice.amount}</span>
                        </li>
                      ))}
                    </ul>
                  </TabsPanel>
                  <TabsPanel value="activity" className="pt-4 text-muted-foreground">
                    INV-1042 was sent to Acme Ltd.
                  </TabsPanel>
                  <TabsPanel value="settings" className="pt-4 text-muted-foreground">
                    Invoices are due 14 days after they are sent.
                  </TabsPanel>
                </Tabs>
              </Card>
            </div>
            <div
              data-backdrop={photo.hint}
              data-slot="looks-photo"
              className="relative h-60 overflow-hidden rounded-[var(--card-radius,var(--radius-card))] border-[length:var(--card-border-width,var(--border-width-surface,1px))] border-[color:var(--card-border-color,var(--border-color-surface,var(--border)))] shadow-[shadow:var(--card-shadow,0_0_#0000)] @3xl:h-84.5"
            >
              <img
                src={photo.src}
                alt={photo.alt}
                className="absolute inset-0 size-full object-cover"
              />
              <span
                data-mode="dark"
                className="absolute start-3.5 top-3.5 rounded-full bg-background/70 px-2.5 py-0.5 text-foreground text-xs"
              >
                {photo.label}
              </span>
              <div className="absolute inset-x-0 bottom-4.5 flex justify-center">
                <Toolbar aria-label="Player" variant="floating">
                  <ToolbarButton aria-label="Previous">
                    <PreviousIcon />
                  </ToolbarButton>
                  <Tooltip
                    content="Pause"
                    shortcut="Space"
                    open={popup === "tooltip"}
                    onOpenChange={noop}
                    container={layer}
                  >
                    <ToolbarButton aria-label="Pause">
                      <PauseIcon />
                    </ToolbarButton>
                  </Tooltip>
                  <ToolbarButton aria-label="Next">
                    <NextIcon />
                  </ToolbarButton>
                </Toolbar>
              </div>
            </div>
          </div>
        </div>
      )}
      {(layer) => (
        <>
          {popup === "dialog" ? <DeleteDialog container={layer} /> : null}
          {popup === "sheet" ? <InvoiceSheet container={layer} /> : null}
          {popup === "toast" ? <SentToast /> : null}
        </>
      )}
    </PopupHost>
  );
}

/**
 * The screen and the layer its open popups render in. The layer takes no focus and no pointer, so
 * a popup shown open is a picture of itself and never takes focus from the page around it. The
 * layer element is kept in state, so the screen's menu and tooltip can render into it too.
 * Layout containment makes the layer the box a fixed popup sits in, so a menu that docks to the
 * bottom of a phone screen docks to the bottom of the sample instead of the page.
 */
function PopupHost({
  children: [screen, popups],
}: {
  children: [(layer: HTMLElement | null) => ReactNode, (layer: HTMLElement) => ReactNode];
}) {
  const [layer, setLayer] = useState<HTMLElement | null>(null);
  return (
    <>
      {screen(layer)}
      <div
        ref={setLayer}
        inert
        data-slot="looks-popups"
        className="pointer-events-none absolute inset-0 z-10 overflow-hidden [contain:layout]"
      >
        {layer ? popups(layer) : null}
      </div>
    </>
  );
}

export interface LooksTileProps {
  popup: LooksPopup;
}

/**
 * A small form of the screen for comparing looks side by side: the app header, the billing card
 * and the popup. Every tile renders the same markup; only the look around it differs.
 */
export function LooksTile({ popup }: LooksTileProps) {
  const id = useId();
  return (
    <PopupHost>
      {(layer) => (
        <div
          data-slot="looks-tile"
          className="relative flex h-full flex-col text-foreground text-sm"
        >
          <header
            data-chrome="nearest"
            className="flex h-10 shrink-0 items-center gap-3.5 border-border border-b bg-background ps-4 pe-2 text-[0.8125rem]"
          >
            <span className="font-bold">Acme</span>
            <span className="font-semibold">Overview</span>
            <span className="text-muted-foreground">Invoices</span>
            <span className="flex-1" />
            <div inert className="contents">
              <DropdownMenu
                open={popup === "menu"}
                onOpenChange={noop}
                modal={false}
                align="end"
                container={layer}
                trigger={
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Invoice actions"
                    className="size-8"
                  >
                    <MoreIcon />
                  </Button>
                }
              >
                <DropdownMenuItem>Download PDF</DropdownMenuItem>
                <DropdownMenuItem>Send reminder</DropdownMenuItem>
                <DropdownMenuItem variant="destructive">Delete invoice</DropdownMenuItem>
              </DropdownMenu>
            </div>
          </header>
          <div className="p-4">
            <Card padding="md" className="gap-3">
              <CardTitle className="text-sm">Billing address</CardTitle>
              <div className="flex flex-col gap-1.5">
                <label htmlFor={`${id}-name`} className="text-xs">
                  Full name
                </label>
                <Input id={`${id}-name`} size="sm" defaultValue="Priya Raman" />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" size="sm">
                  Cancel
                </Button>
                <Tooltip
                  content="Save"
                  shortcut="Mod+S"
                  open={popup === "tooltip"}
                  onOpenChange={noop}
                  container={layer}
                >
                  <Button size="sm">Save</Button>
                </Tooltip>
              </div>
            </Card>
          </div>
        </div>
      )}
      {(layer) => (
        <>
          {popup === "dialog" ? <DeleteDialog container={layer} short /> : null}
          {popup === "sheet" ? <InvoiceSheet container={layer} short /> : null}
          {popup === "toast" ? <SentToast short /> : null}
        </>
      )}
    </PopupHost>
  );
}
