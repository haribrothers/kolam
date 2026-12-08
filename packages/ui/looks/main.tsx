import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { Button } from "../src/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "../src/card/card";
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../src/dialog";
import { Input } from "../src/input";
import { type Primitives, PrimitivesProvider } from "../src/primitives";
import { Select, SelectItem } from "../src/select";
import { Tabs, TabsList, TabsPanel, TabsTab } from "../src/tabs";
import { effects, liquidSupported } from "./effects";
import { type EffectId, type LookId, looks, looksCss, type Radius } from "./looks";
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "./looks.css";

type Mode = "light" | "dark" | "high-contrast";
type View = "screen" | "compare";
type Glass = "frosted" | "liquid";
type Transparency = "normal" | "reduce";

const style = document.createElement("style");
style.textContent = looksCss();
document.head.append(style);

function readParams() {
  const params = new URLSearchParams(location.search);
  const look = (params.get("look") ?? "flat") as LookId;
  const mode = (params.get("mode") ?? "light") as Mode;
  const primitives = (params.get("primitives") === "radix" ? "radix" : "base-ui") as Primitives;
  const view = (params.get("view") === "compare" ? "compare" : "screen") as View;
  const radius = (params.get("radius") ?? "md") as Radius;
  const glass = (params.get("glass") === "liquid" ? "liquid" : "frosted") as Glass;
  const transparency = (
    params.get("transparency") === "reduce" ? "reduce" : "normal"
  ) as Transparency;
  const on = (params.get("effects") ?? "").split(",").filter(Boolean) as EffectId[];
  return { look, mode, primitives, view, radius, glass, transparency, effects: on };
}

function modeAttrs(mode: Mode) {
  return mode === "high-contrast"
    ? { "data-mode": "light", "data-theme": "high-contrast" }
    : { "data-mode": mode, "data-theme": undefined };
}

function Picker<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <label className="flex items-center gap-2 text-muted-foreground text-xs">
      {label}
      <select
        className="h-8 rounded-md border border-border bg-surface px-2 text-foreground text-sm"
        value={value}
        onChange={(event) => onChange(event.target.value as T)}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

const roles = (
  <>
    <SelectItem value="viewer">Viewer</SelectItem>
    <SelectItem value="editor">Editor</SelectItem>
    <SelectItem value="admin">Admin</SelectItem>
  </>
);

const invoices = [
  { name: "Bluebell Foods", id: "INV-2041", amount: "₹42,000", status: "Paid" },
  { name: "Kaveri Logistics", id: "INV-2040", amount: "₹1,18,500", status: "Due 4 Dec" },
  { name: "Nila Studios", id: "INV-2038", amount: "₹16,200", status: "Overdue" },
];

/** The parts that render in place, for the compare view, where overlays can't follow each look. */
function Parts() {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap gap-2">
        <Button>Send invite</Button>
        <Button variant="secondary">Draft</Button>
        <Button variant="outline">Export</Button>
        <Button variant="ghost">Cancel</Button>
      </div>
      <div className="flex flex-col gap-2">
        <Input aria-label="Email" placeholder="name@company.com" />
        <Input aria-label="Email with an error" defaultValue="vikram@" aria-invalid />
        <Select aria-label="Role" defaultValue="editor">
          {roles}
        </Select>
      </div>
      <Tabs defaultValue="open" variant="pill">
        <TabsList aria-label="Tickets">
          <TabsTab value="open" count={3}>
            Open
          </TabsTab>
          <TabsTab value="waiting">Waiting</TabsTab>
          <TabsTab value="solved">Solved</TabsTab>
        </TabsList>
      </Tabs>
      <Tabs defaultValue="overview">
        <TabsList aria-label="Sections">
          <TabsTab value="overview">Overview</TabsTab>
          <TabsTab value="invoices">Invoices</TabsTab>
          <TabsTab value="reports">Reports</TabsTab>
        </TabsList>
      </Tabs>
      <Card>
        <CardHeader>
          <CardTitle>Revenue</CardTitle>
          <CardDescription>Last 30 days</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="font-semibold text-2xl tabular-nums">₹8,42,100</p>
          <p className="text-success-text text-sm">+12% vs October</p>
        </CardContent>
      </Card>
    </div>
  );
}

function Screen() {
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
      <Card>
        <CardHeader>
          <CardTitle>Invite a teammate</CardTitle>
          <CardDescription>They get an email with a link that works for 7 days.</CardDescription>
        </CardHeader>
        <CardContent className="gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="invite-email" className="font-medium text-sm">
              Email
            </label>
            <Input id="invite-email" placeholder="name@company.com" />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="invite-email-error" className="font-medium text-sm">
              Second email
            </label>
            <Input id="invite-email-error" defaultValue="vikram@" aria-invalid />
            <p className="text-danger-text text-xs">Enter a full email address.</p>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="invite-role" className="font-medium text-sm">
              Role
            </label>
            <Select id="invite-role" defaultValue="editor">
              {roles}
            </Select>
          </div>
          <Input aria-label="Disabled" placeholder="Disabled" disabled />
        </CardContent>
        <CardFooter className="justify-end">
          <Button variant="ghost">Cancel</Button>
          <Button>Send invite</Button>
        </CardFooter>
      </Card>

      <div className="flex flex-col gap-6">
        <div className="grid grid-cols-3 gap-4">
          {[
            ["Revenue", "₹8,42,100", "+12% vs October"],
            ["Open invoices", "23", "₹1,86,400 due"],
            ["Overdue", "4", "₹38,200"],
          ].map(([title, value, note]) => (
            <Card key={title} padding="md">
              <CardDescription>{title}</CardDescription>
              <p className="font-semibold text-xl tabular-nums">{value}</p>
              <p className="text-muted-foreground text-xs">{note}</p>
            </Card>
          ))}
        </div>

        <Tabs defaultValue="open" variant="pill">
          <TabsList aria-label="Invoices by status">
            <TabsTab value="open" count={3}>
              Open
            </TabsTab>
            <TabsTab value="paid">Paid</TabsTab>
            <TabsTab value="overdue">Overdue</TabsTab>
          </TabsList>
          <TabsPanel value="open">
            <Card padding="sm" className="gap-0">
              {invoices.map((invoice) => (
                <div
                  key={invoice.id}
                  className="flex items-center justify-between gap-4 border-border border-b px-2 py-2.5 text-sm last:border-b-0"
                >
                  <span className="font-medium">{invoice.name}</span>
                  <span className="font-mono text-muted-foreground text-xs">{invoice.id}</span>
                  <span className="tabular-nums">{invoice.amount}</span>
                </div>
              ))}
            </Card>
          </TabsPanel>
          <TabsPanel value="paid">
            <p className="py-3 text-muted-foreground text-sm">No paid invoices this week.</p>
          </TabsPanel>
          <TabsPanel value="overdue">
            <p className="py-3 text-muted-foreground text-sm">Nila Studios is 12 days late.</p>
          </TabsPanel>
        </Tabs>

        <Tabs defaultValue="general">
          <TabsList aria-label="Settings">
            <TabsTab value="general">General</TabsTab>
            <TabsTab value="billing">Billing</TabsTab>
            <TabsTab value="members">Members</TabsTab>
          </TabsList>
          <TabsPanel value="general">
            <div className="flex flex-wrap items-center gap-2 py-4">
              <Button size="sm">Save</Button>
              <Button size="sm" variant="secondary">
                Duplicate
              </Button>
              <Button size="sm" variant="outline">
                Export
              </Button>
              <Button size="sm" variant="destructive">
                Delete
              </Button>
              <Button size="sm" variant="link">
                Learn more
              </Button>
            </div>
          </TabsPanel>
          <TabsPanel value="billing">
            <p className="py-4 text-muted-foreground text-sm">Billing settings.</p>
          </TabsPanel>
          <TabsPanel value="members">
            <p className="py-4 text-muted-foreground text-sm">5 members.</p>
          </TabsPanel>
        </Tabs>

        <Dialog>
          <DialogTrigger render={<Button variant="outline" className="self-start" />}>
            Rename project
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Rename project</DialogTitle>
              <DialogDescription>Links to the old name keep working.</DialogDescription>
            </DialogHeader>
            <DialogBody className="flex flex-col gap-3">
              <Input aria-label="Project name" defaultValue="Acme admin" />
              <Select aria-label="Owner" defaultValue="admin">
                {roles}
              </Select>
            </DialogBody>
            <DialogFooter>
              <DialogClose render={<Button variant="ghost" />}>Cancel</DialogClose>
              <DialogClose render={<Button />}>Rename</DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
      <Media />
    </div>
  );
}

const bus = { src: "/17_night_bus_collective.jpg", alt: "People on a bus at night" };
const print = { src: "/03_block_print_table_runner.jpg", alt: "A block-printed table runner" };

// The app knows what it puts behind its controls; without a hint glass has to guess.
const photos = [
  {
    id: "bus-none",
    ...bus,
    backdrop: undefined,
    mode: "light",
    center: false,
    title: "Dark photo · no hint",
    note: "Default glass guesses light: dark labels over a dark, busy photo.",
  },
  {
    id: "bus-dark",
    ...bus,
    backdrop: "dark",
    mode: "dark",
    center: false,
    title: 'Dark photo · data-backdrop="dark"',
    note: "The glass takes a dark tint and light labels.",
  },
  {
    id: "print-none",
    ...print,
    backdrop: undefined,
    mode: "light",
    center: true,
    title: "Busy pattern · no hint",
    note: "The pattern shows through and competes with the labels.",
  },
  {
    id: "print-busy",
    ...print,
    backdrop: "busy",
    mode: "light",
    center: true,
    title: 'Busy pattern · data-backdrop="busy"',
    note: "The glass turns more solid so the labels stay clear.",
  },
] as const;

/** Floating controls over photos, to test glass where the backdrop is unknown. */
function Media() {
  return (
    <section aria-label="Photos" className="flex flex-col gap-3 lg:col-span-2">
      <h2 className="font-semibold text-base">Floating controls over photos</h2>
      <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-4">
        {photos.map((photo) => (
          <figure key={photo.id} className="flex flex-col gap-2">
            <div
              data-backdrop={photo.backdrop}
              className="relative aspect-[4/3] overflow-hidden rounded-card"
            >
              <img src={photo.src} alt={photo.alt} className="size-full object-cover" />
              <div
                data-float=""
                data-mode={photo.mode}
                className={`absolute inset-x-3 flex items-center gap-1 rounded-[var(--button-radius,var(--radius-overlay))] p-1 ${photo.center ? "top-1/2 -translate-y-1/2" : "bottom-3"}`}
              >
                <Button size="sm" variant="ghost">
                  Share
                </Button>
                <Button size="sm" variant="ghost">
                  Save
                </Button>
                <span className="ms-auto px-2 text-muted-foreground text-xs tabular-nums">
                  3 / 8
                </span>
              </div>
            </div>
            <figcaption className="text-xs">
              <span className="font-mono">{photo.title}</span>
              <span className="block text-muted-foreground">{photo.note}</span>
            </figcaption>
          </figure>
        ))}
      </div>
      <div className="h-[60vh]" aria-hidden="true" />
    </section>
  );
}

function TokenPanel({ look, on }: { look: LookId; on: EffectId[] }) {
  const entries = Object.entries(looks.find((item) => item.id === look)?.tokens ?? {});
  return (
    <aside className="flex flex-col gap-2 self-start rounded-lg border border-border bg-surface p-4 text-xs xl:sticky xl:top-20">
      <p className="font-semibold text-sm">Effects on ({on.length})</p>
      {effects
        .filter((effect) => on.includes(effect.id))
        .map((effect) => (
          <p key={effect.id}>
            <span className="font-medium">{effect.name}:</span> {effect.description}{" "}
            <span className="text-muted-foreground">Reduced motion: {effect.reducedMotion}</span>
          </p>
        ))}
      {on.includes("liquid") && !liquidSupported() ? (
        <p className="text-warning-text">
          This browser keeps frosted glass: refraction needs Chromium.
        </p>
      ) : null}
      <p className="font-semibold text-sm">Tokens this look sets ({entries.length})</p>
      {entries.length === 0 ? (
        <p className="text-muted-foreground">None: every component uses its default.</p>
      ) : (
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 font-mono">
          {entries.map(([name, value]) => (
            <div key={name} className="contents">
              <dt className="text-foreground">{name}</dt>
              <dd className="break-all text-muted-foreground">{value}</dd>
            </div>
          ))}
        </dl>
      )}
    </aside>
  );
}

function App() {
  const [state, setState] = useState(readParams);
  const { look, mode, primitives, view, radius, glass, transparency } = state;
  const on = state.effects;

  useEffect(() => {
    const html = document.documentElement;
    html.dataset.look = look;
    html.dataset.radius = radius;
    html.dataset.glass = glass;
    html.dataset.transparency = transparency;
    const attrs = modeAttrs(mode);
    html.dataset.mode = attrs["data-mode"];
    if (attrs["data-theme"]) html.dataset.theme = attrs["data-theme"];
    else delete html.dataset.theme;
    const params = new URLSearchParams({
      look,
      mode,
      primitives,
      view,
      radius,
      glass,
      transparency,
      effects: on.join(","),
    });
    history.replaceState(null, "", `?${params}`);
  }, [look, mode, primitives, view, radius, glass, transparency, on]);

  // Each effect installs from outside the components and is removed when switched off.
  useEffect(() => {
    const stops = effects
      .filter((effect) => on.includes(effect.id))
      .map((effect) => effect.install());
    return () => {
      for (const stop of stops) stop();
    };
  }, [on]);

  const toggle = (id: EffectId) =>
    set({ effects: on.includes(id) ? on.filter((item) => item !== id) : [...on, id] });

  const set = (patch: Partial<typeof state>) => setState((current) => ({ ...current, ...patch }));
  const current = looks.find((item) => item.id === look);

  return (
    <PrimitivesProvider value={primitives}>
      <header
        data-chrome=""
        className="sticky top-0 z-10 flex flex-wrap items-center gap-x-4 gap-y-2 border-b px-6 py-3"
      >
        <h1 className="me-auto font-semibold text-base">Kolam looks · prototype</h1>
        <Picker
          label="View"
          value={view}
          onChange={(value) => set({ view: value })}
          options={[
            { value: "screen", label: "One look" },
            { value: "compare", label: "Compare all" },
          ]}
        />
        <Picker
          label="Look"
          value={look}
          // Picking a look applies the radius it suggests
          // and its effects; changing either afterwards wins.
          onChange={(value) => {
            const suggests = looks.find((item) => item.id === value)?.suggests;
            set({
              look: value,
              ...(suggests?.radius ? { radius: suggests.radius } : {}),
              effects: suggests?.effects ?? [],
            });
          }}
          options={looks.map((item) => ({ value: item.id, label: item.name }))}
        />
        <Picker
          label="Radius"
          value={radius}
          onChange={(value) => set({ radius: value })}
          options={[
            { value: "none", label: "None" },
            { value: "sm", label: "Small" },
            { value: "md", label: "Medium" },
            { value: "lg", label: "Large" },
            { value: "full", label: "Full" },
          ]}
        />
        <Picker
          label="Mode"
          value={mode}
          onChange={(value) => set({ mode: value })}
          options={[
            { value: "light", label: "Light" },
            { value: "dark", label: "Dark" },
            { value: "high-contrast", label: "High contrast" },
          ]}
        />
        <Picker
          label="Glass"
          value={glass}
          onChange={(value) => set({ glass: value })}
          options={[
            { value: "frosted", label: "Frosted" },
            { value: "liquid", label: "Liquid" },
          ]}
        />
        <Picker
          label="Transparency"
          value={transparency}
          onChange={(value) => set({ transparency: value })}
          options={[
            { value: "normal", label: "Normal" },
            { value: "reduce", label: "Reduce" },
          ]}
        />
        <Picker
          label="Primitives"
          value={primitives}
          onChange={(value) => set({ primitives: value })}
          options={[
            { value: "base-ui", label: "Base UI" },
            { value: "radix", label: "Radix" },
          ]}
        />
        <fieldset className="flex basis-full flex-wrap items-center justify-end gap-4 text-xs">
          <legend className="sr-only">Effects</legend>
          <span className="text-muted-foreground">Effects</span>
          {effects.map((effect) => (
            <label key={effect.id} className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={on.includes(effect.id)}
                onChange={() => toggle(effect.id)}
              />
              {effect.name}
            </label>
          ))}
        </fieldset>
      </header>

      {view === "screen" ? (
        <main className="mx-auto grid max-w-7xl gap-6 p-6 xl:grid-cols-[1fr_320px]">
          <div className="flex flex-col gap-4">
            <p className="text-muted-foreground text-sm">
              <span className="font-semibold text-foreground">{current?.name}</span> ·{" "}
              {current?.summary}
            </p>
            <Screen />
          </div>
          <TokenPanel look={look} on={on} />
        </main>
      ) : (
        <main className="grid grid-cols-5 gap-0">
          {looks.map((item) => (
            <section
              key={item.id}
              data-look={item.id}
              {...modeAttrs(mode)}
              aria-label={item.name}
              className="flex min-w-0 flex-col gap-4 p-5 text-foreground [background:var(--look-backdrop,var(--background))]"
            >
              <h2 className="font-semibold text-sm">{item.name}</h2>
              <Parts />
            </section>
          ))}
        </main>
      )}
    </PrimitivesProvider>
  );
}

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
