import { Button } from "../button";
import { Card, CardDescription, CardHeader, CardTitle } from "../card";
import { LightPour } from ".";
import { lightPourPresets } from "./presets";

/** Light pour at rest in every preset, falling on a small card. */
export function LightPourStates() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-6">
      {(Object.keys(lightPourPresets) as (keyof typeof lightPourPresets)[]).map((preset) => (
        <section key={preset} className="flex flex-col gap-2">
          <p className="caption text-muted-foreground">preset: {preset}</p>
          <LightPour
            preset={preset}
            className="flex h-64 items-end justify-center rounded-card border border-border bg-background px-6 pb-6"
          >
            <Card data-light-target="" padding="md" className="w-full max-w-60">
              <CardHeader>
                <CardTitle>Studio for teams</CardTitle>
                <CardDescription>Shared themes.</CardDescription>
              </CardHeader>
              <Button size="sm" className="w-fit">
                Start a trial
              </Button>
            </Card>
          </LightPour>
        </section>
      ))}
    </div>
  );
}
