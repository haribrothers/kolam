"use client";

import { Alert } from "@internal/ui/components/alert";
import { Avatar, AvatarGroup } from "@internal/ui/components/avatar";
import { Badge } from "@internal/ui/components/badge";
import { Button } from "@internal/ui/components/button";
import { Card, CardContent } from "@internal/ui/components/card";
import { Checkbox } from "@internal/ui/components/checkbox";
import { Field } from "@internal/ui/components/field";
import { Input } from "@internal/ui/components/input";
import { Kbd } from "@internal/ui/components/kbd";
import { Progress } from "@internal/ui/components/progress";
import { Select, SelectItem } from "@internal/ui/components/select";
import { Separator } from "@internal/ui/components/separator";
import { Spinner } from "@internal/ui/components/spinner";
import { Switch } from "@internal/ui/components/switch";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@internal/ui/components/tabs";
import { Toast } from "@internal/ui/components/toast";
import { Tooltip } from "@internal/ui/components/tooltip";
import { type ReactNode, useLayoutEffect, useRef, useState } from "react";

const sheets = [
  { mode: "light", title: "Kolam · Light" },
  { mode: "dark", title: "Kolam · Dark" },
] as const;

/** Shows a field as it looks once the person has left it, so its error is showing. */
function AfterBlur({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    ref.current
      ?.querySelector("input")
      ?.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
  }, []);
  return <div ref={ref}>{children}</div>;
}

/** The tooltip drawn open inside the sheet, next to its trigger. */
function ShownTooltip({ id }: { id: string }) {
  const [container, setContainer] = useState<HTMLElement | null>(null);
  return (
    <div className="relative flex items-center" data-sample="tooltip">
      {container ? (
        <Tooltip open content="Tooltip" side="right" container={container}>
          <Button size="sm" variant="ghost" aria-label={`Tooltip trigger, ${id}`}>
            <span aria-hidden="true">?</span>
          </Button>
        </Tooltip>
      ) : null}
      <div ref={setContainer} />
    </div>
  );
}

function Sheet({ mode, title }: (typeof sheets)[number]) {
  const id = `overview-${mode}`;
  return (
    <section
      aria-labelledby={`${id}-title`}
      data-theme="kolam"
      data-mode={mode}
      data-density="default"
      data-testid={id}
      className="flex flex-col gap-6 bg-background p-10 text-foreground"
    >
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id={`${id}-title`} className="h3">
          {title}
        </h2>
        <code className="code-sm text-muted-foreground">{`theme="kolam" mode="${mode}"`}</code>
      </header>

      <div className="flex flex-wrap items-center gap-3" data-sample="buttons">
        <Button>Primary</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="outline">Outline</Button>
        <Button variant="ghost">Ghost</Button>
        <Button variant="destructive">Delete</Button>
        <Button size="sm">Small</Button>
        <Button className="shadow-focus-ring" data-sample="focused">
          Focused
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2" data-sample="fields">
        <Field label="Email">
          <Input type="email" placeholder="you@company.com" />
        </Field>
        <Field label="Plan">
          <Select defaultValue="pro" aria-label="Plan">
            <SelectItem value="free">Free</SelectItem>
            <SelectItem value="pro">Pro</SelectItem>
            <SelectItem value="team">Team</SelectItem>
          </Select>
        </Field>
        <AfterBlur>
          <Field label="Password" error="Use at least 12 characters.">
            <Input type="password" defaultValue="kolam" data-sample="invalid-password" />
          </Field>
        </AfterBlur>
        <div className="flex flex-col justify-center gap-3 sm:pt-6">
          <Checkbox label="Email me updates" defaultChecked />
          <Switch label="Dark mode" defaultChecked />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2" data-sample="badges">
        <Badge>Default</Badge>
        <Badge variant="accent">Accent</Badge>
        <Badge variant="outline">Outline</Badge>
        <Badge variant="success">Paid</Badge>
        <Badge variant="warning">Due soon</Badge>
        <Badge variant="danger">Overdue</Badge>
      </div>

      <div data-sample="tabs">
        <Tabs defaultValue="overview" variant="pill">
          <TabsList aria-label={`Report, ${mode}`}>
            <TabsTab value="overview">Overview</TabsTab>
            <TabsTab value="analytics">Analytics</TabsTab>
            <TabsTab value="reports">Reports</TabsTab>
          </TabsList>
          <TabsPanel value="overview">
            <span className="sr-only">Overview</span>
          </TabsPanel>
          <TabsPanel value="analytics">
            <span className="sr-only">Analytics</span>
          </TabsPanel>
          <TabsPanel value="reports">
            <span className="sr-only">Reports</span>
          </TabsPanel>
        </Tabs>
      </div>

      <div className="grid items-start gap-4 sm:grid-cols-2">
        <Card data-sample="card">
          <CardContent className="flex flex-col gap-2">
            <p className="text-muted-foreground text-sm">Active users</p>
            <p className="h2 tabular-nums">12,480</p>
            <Progress value={64} aria-label="Active users against the goal" />
          </CardContent>
        </Card>
        <div data-sample="toast">
          <Toast variant="success" title="Theme published" description="kolam-turmeric is live." />
        </div>
      </div>

      <div data-sample="alert">
        <Alert variant="accent">Pro is a one-time purchase. Updates are included for life.</Alert>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <div data-sample="avatars">
          <AvatarGroup size="md">
            <Avatar name="Vani Rao" />
            <Avatar name="Sanjay Chari" />
          </AvatarGroup>
        </div>
        <ShownTooltip id={mode} />
        <span data-sample="kbd">
          <Kbd keys={["⌘", "K"]} />
        </span>
        <Separator className="min-w-12 flex-1" />
        <span data-sample="spinner">
          <Spinner delay={0} label={`Loading, ${mode}`} />
        </span>
      </div>

      <footer className="mt-auto flex flex-col gap-3">
        <Separator />
        <p className="text-muted-foreground text-sm">
          <strong className="font-medium text-foreground">Corners</strong> · Controls 8 · badges 6 ·
          overlays 10 · cards 12 · avatars, switches, dots round
        </p>
      </footer>
    </section>
  );
}

/** Kolam's samples side by side in light and dark: one size, corner, focus and state system. */
export function OverviewSheet() {
  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <h1 className="sr-only">Components overview</h1>
      {sheets.map((sheet) => (
        <Sheet key={sheet.mode} {...sheet} />
      ))}
    </main>
  );
}
