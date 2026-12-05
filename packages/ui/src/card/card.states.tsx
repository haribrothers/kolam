import type { ReactNode } from "react";
import { Button } from "../button";
import { Card, CardAction, CardDescription, CardFooter, CardHeader, CardTitle } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      <div className="flex flex-col gap-3">{children}</div>
    </section>
  );
}

function TeamPlan() {
  return (
    <>
      <CardHeader>
        <CardTitle>Team plan</CardTitle>
        <CardAction>
          <span className="rounded-badge bg-accent-subtle px-2 py-0.5 font-medium text-accent-text text-xs">
            Popular
          </span>
        </CardAction>
        <CardDescription>Up to 10 people, one-time payment.</CardDescription>
      </CardHeader>
      <CardFooter>
        <Button size="sm">Choose</Button>
        <Button size="sm" variant="ghost">
          Compare
        </Button>
      </CardFooter>
    </>
  );
}

/** Every state on the Card sheet: default, selected, interactive focus, inset style, paddings. */
export function CardStates() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-4">
      <Panel label="default">
        <Card>
          <TeamPlan />
        </Card>
      </Panel>
      <Panel label="selected">
        <Card selected>
          <TeamPlan />
        </Card>
      </Panel>
      <Panel label="hover (interactive)">
        <Card variant="interactive" data-state-hover="">
          <TeamPlan />
        </Card>
      </Panel>
      <Panel label="focus (interactive)">
        <Card variant="interactive" tabIndex={0} data-state-focus="">
          <TeamPlan />
        </Card>
      </Panel>
      <Panel label="inset style">
        <div data-layout-style="inset" className="rounded-3xl bg-inset-ground p-3">
          <Card>
            <CardHeader>
              <CardTitle>Team plan</CardTitle>
              <CardDescription>Up to 10 people.</CardDescription>
            </CardHeader>
          </Card>
        </div>
      </Panel>
      <Panel label="padding sm · md · lg">
        {(["sm", "md", "lg"] as const).map((padding) => (
          <Card key={padding} padding={padding}>
            <CardTitle>{`Padding ${padding}`}</CardTitle>
          </Card>
        ))}
      </Panel>
    </div>
  );
}
