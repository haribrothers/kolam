import type { ReactNode } from "react";
import { Button } from "../button";
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from "../card";
import { DismissEffect } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4">
      <p className="caption text-muted-foreground">{label}</p>
      {children}
    </section>
  );
}

/** A card wrapped for each style, at rest with its Dismiss button. */
export function DismissEffectStates() {
  return (
    <div className="grid max-w-4xl grid-cols-3 gap-4">
      {(["shred", "crumple", "tear"] as const).map((style) => (
        <Panel key={style} label={style}>
          <DismissEffect style={style}>
            <Card>
              <CardHeader>
                <CardTitle>Theme shared</CardTitle>
                <CardDescription>Monsoon is in the marketplace.</CardDescription>
              </CardHeader>
              <CardFooter>
                <Button variant="outline" size="sm" data-dismiss="">
                  Dismiss
                </Button>
              </CardFooter>
            </Card>
          </DismissEffect>
        </Panel>
      ))}
    </div>
  );
}
