"use client";

import { Button } from "@internal/ui/components/button";
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@internal/ui/components/card";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@internal/ui/components/dialog";
import { DropdownMenu, DropdownMenuItem } from "@internal/ui/components/dropdown-menu";
import { Input } from "@internal/ui/components/input";
import { Select, SelectItem } from "@internal/ui/components/select";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@internal/ui/components/tabs";
import { useEffect, useState } from "react";
import { type GlassBackdrop, glassBackdrops } from "@/components/docs/glass-backdrops";
import { PlaybackToolbar } from "@/components/docs/glass-surfaces-live";

/** The pictures under the floating toolbars: one with no hint, then one for each hint. */
const pictures: (
  | GlassBackdrop
  | { id: "no-hint"; label: string; hint: undefined; background: string; bordered?: boolean }
)[] = [
  {
    id: "no-hint",
    label: "No hint",
    hint: undefined,
    background: glassBackdrops[0]?.background ?? "",
  },
  ...glassBackdrops,
];

const noop = () => {};

/**
 * An app header marked as chrome, a button, an outline button, a focused and an invalid input, a
 * select, a card, both tab styles, an open dialog and an open menu, and the floating toolbar over
 * a picture with each backdrop hint, drawn in one look. The page scrolls, so the header can follow
 * it. Popups render at the end of <body>, so the
 * mode, theme, transparency and radius go on <html>.
 */
export function LooksSample({
  look,
  mode,
  theme,
  transparency,
  radius,
}: {
  look: string;
  mode: "light" | "dark";
  theme: "high-contrast" | undefined;
  transparency: "reduce" | undefined;
  radius: "none" | undefined;
}) {
  const [ready, setReady] = useState(false);
  const [dialogBox, setDialogBox] = useState<HTMLElement | null>(null);
  const [menuBox, setMenuBox] = useState<HTMLElement | null>(null);

  useEffect(() => {
    const html = document.documentElement;
    const set = (name: string, value: string | undefined) =>
      value ? html.setAttribute(name, value) : html.removeAttribute(name);
    // The look goes on <body>, which paints the page's ground, as a project's look block does.
    if (look === "flat") document.body.removeAttribute("data-look");
    else document.body.setAttribute("data-look", look);
    set("data-mode", mode);
    set("data-theme", theme);
    set("data-transparency", transparency);
    set("data-radius", radius);
    setReady(true);
  }, [look, mode, theme, transparency, radius]);

  return (
    <main
      data-ready={ready && dialogBox && menuBox ? "" : undefined}
      aria-labelledby="looks-sample-title"
      // The open dialog is drawn without its dimmed backdrop, so its glass shows over the page.
      className="min-h-dvh p-8 text-foreground [&_[data-slot=dialog-backdrop]]:hidden"
    >
      <h1 id="looks-sample-title" className="sr-only">
        {look} look sample
      </h1>
      <header
        data-chrome=""
        data-sample="chrome"
        className="sticky top-0 z-10 -mx-8 -mt-8 mb-8 flex h-12 items-center gap-4 border-border border-b bg-background px-8 font-semibold text-sm"
      >
        Acme
        <nav aria-label="Sections" className="flex gap-3 font-normal text-muted-foreground">
          <span className="font-medium text-foreground">Overview</span>
          <span>Invoices</span>
          <span>Customers</span>
        </nav>
      </header>
      <div className="grid max-w-5xl gap-8 md:grid-cols-2">
        <div className="flex flex-col gap-6">
          <div className="flex flex-wrap gap-3">
            <Button data-sample="button">Save changes</Button>
            <Button data-sample="outline" variant="outline">
              Cancel
            </Button>
            <Button data-sample="pressed" data-state-pressed="">
              Pressed
            </Button>
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="looks-name" className="font-medium text-sm">
              Project name
            </label>
            <Input id="looks-name" data-sample="focused" data-state-focus="" defaultValue="Kolam" />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="looks-slug" className="font-medium text-sm">
              Slug
            </label>
            <Input id="looks-slug" data-sample="invalid" invalid defaultValue="Kolam UI" />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="looks-plan" className="font-medium text-sm">
              Plan
            </label>
            <Select id="looks-plan" defaultValue="team">
              <SelectItem value="solo">Solo</SelectItem>
              <SelectItem value="team">Team</SelectItem>
            </Select>
          </div>
          <Card data-sample="card">
            <CardHeader>
              <CardTitle>Team plan</CardTitle>
              <CardDescription>Up to 10 people, one-time payment.</CardDescription>
            </CardHeader>
            <CardFooter>
              <Button size="sm">Choose</Button>
            </CardFooter>
          </Card>
          <Tabs defaultValue="overview" variant="pill">
            <TabsList aria-label="Pill tabs" data-sample="pill-tabs">
              <TabsTab value="overview">Overview</TabsTab>
              <TabsTab value="activity">Activity</TabsTab>
            </TabsList>
            <TabsPanel value="overview" className="py-2 text-sm">
              Three components changed this week.
            </TabsPanel>
            <TabsPanel value="activity" className="py-2 text-sm">
              Asha published the theme.
            </TabsPanel>
          </Tabs>
          <Tabs defaultValue="overview">
            <TabsList aria-label="Underline tabs" data-sample="underline-tabs">
              <TabsTab value="overview">Overview</TabsTab>
              <TabsTab value="settings">Settings</TabsTab>
            </TabsList>
            <TabsPanel value="overview" className="py-2 text-sm">
              Three components changed this week.
            </TabsPanel>
            <TabsPanel value="settings" className="py-2 text-sm">
              Name, slug and visibility.
            </TabsPanel>
          </Tabs>
        </div>
        <div className="flex flex-col gap-6">
          <div ref={setMenuBox} className="relative h-48">
            {menuBox ? (
              <DropdownMenu
                open
                onOpenChange={noop}
                container={menuBox}
                trigger={<Button variant="outline">Options</Button>}
              >
                <DropdownMenuItem>Rename</DropdownMenuItem>
                <DropdownMenuItem>Duplicate</DropdownMenuItem>
                <DropdownMenuItem>Archive</DropdownMenuItem>
              </DropdownMenu>
            ) : null}
          </div>
          <div ref={setDialogBox} className="relative h-80">
            {dialogBox ? (
              <Dialog open onOpenChange={noop} adaptive="dialog" size="sm" container={dialogBox}>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Invite people</DialogTitle>
                    <DialogDescription>They get an email with a link.</DialogDescription>
                  </DialogHeader>
                  <DialogBody className="text-sm">Two seats are left on your plan.</DialogBody>
                  <DialogFooter>
                    <Button variant="outline">Cancel</Button>
                    <Button>Send invites</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            ) : null}
          </div>
        </div>
      </div>
      <section
        aria-label="Floating controls over pictures"
        className="mt-8 grid max-w-5xl grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        {pictures.map((picture) => (
          <figure key={picture.id} className="flex flex-col gap-2">
            <div
              data-backdrop={picture.hint}
              data-sample={`backdrop-${picture.id}`}
              className={`relative h-40 overflow-hidden rounded-card ${picture.bordered ? "border border-border" : ""}`}
              style={{ background: picture.background }}
            >
              <div className="absolute inset-x-0 bottom-3 flex justify-center">
                <PlaybackToolbar label={`Playback over ${picture.label}`} />
              </div>
            </div>
            <figcaption className="text-muted-foreground text-xs">
              {picture.label}
              {picture.hint ? ` · data-backdrop="${picture.hint}"` : ""}
            </figcaption>
          </figure>
        ))}
      </section>
      {/* Room to scroll, so the header has content under it. */}
      <div aria-hidden="true" className="h-[120vh]" />
    </main>
  );
}
