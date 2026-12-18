"use client";

import { Button } from "@internal/ui/components/button";
import { SegmentedControl } from "@internal/ui/components/segmented-control";
import { Switch } from "@internal/ui/components/switch";
import { glassRefraction, refractsHere } from "@internal/ui/effects/glass-refraction";
import { ripple } from "@internal/ui/effects/ripple";
import { specular } from "@internal/ui/effects/specular";
import { type ComponentType, useEffect, useState } from "react";
import { CodePanel } from "@/components/live-playground/code-panel";
import { PlaygroundStage } from "@/components/live-playground/playground-stage";
import { useStageView } from "@/components/live-playground/use-stage-view";
import { GlassEffectScene } from "./glass-effect-scene";

/** A component effect, as `ThemeProvider` takes one. */
interface RunnableEffect {
  install: () => () => void;
}

/**
 * Runs an effect while `on`, the way `ThemeProvider effects` does: installed once, cleaned up
 * when it is switched off or the page is left. The site keeps its own light and dark mode, so it
 * runs the effect here and not through a second provider.
 */
function useEffectWhile(effect: RunnableEffect, on: boolean) {
  useEffect(() => (on ? effect.install() : undefined), [effect, on]);
}

export interface ComponentEffectPlaygroundProps {
  /** The code that turns the effect on, shown under the stage. */
  code: string;
}

const modes = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

/**
 * Ripple's playground: real buttons to press, with the effect running for real. "Ripple on"
 * installs it and cleans it up; "Reduced motion" shows the buttons as they are with motion
 * reduced. The disabled and the busy button never ripple.
 */
function RipplePlayground({ code }: ComponentEffectPlaygroundProps) {
  const { view, setView, replay } = useStageView();
  const [on, setOn] = useState(true);
  useEffectWhile(ripple, on);

  return (
    <div
      data-testid="effect-playground"
      data-effect-on={on ? "" : undefined}
      className="overflow-hidden rounded-card border border-border"
    >
      <div
        data-testid="playground-toolbar"
        className="flex flex-wrap items-center gap-x-3 gap-y-2 border-border border-b p-2"
      >
        <SegmentedControl
          size="sm"
          aria-label="Mode"
          value={view.mode === "dark" ? "dark" : "light"}
          onValueChange={(mode) => setView({ ...view, mode: mode === "dark" ? "dark" : "light" })}
          options={modes}
        />
        <Switch
          size="sm"
          label="Reduced motion"
          checked={view.reduced}
          onCheckedChange={(reduced) => setView({ ...view, reduced })}
          className="px-1"
        />
        <Switch size="sm" label="Ripple on" checked={on} onCheckedChange={setOn} className="px-1" />
        <p className="ms-auto px-1 text-muted-foreground text-sm">Press any button</p>
      </div>
      <PlaygroundStage view={view} replay={replay}>
        <div className="flex flex-col items-center gap-5">
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Button>Save changes</Button>
            <Button variant="outline">Cancel</Button>
            <Button variant="ghost">More options</Button>
            {/* The accent as a tint under accent text: the pair that reads at this size. */}
            <Button className="bg-accent-subtle text-accent-text hover:bg-accent-subtle active:bg-accent-subtle">
              Publish
            </Button>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Button disabled>Delete</Button>
            <Button loading>Saving…</Button>
            <p className="text-muted-foreground text-sm">Disabled and busy buttons never ripple.</p>
          </div>
          <p className="text-center text-muted-foreground text-sm">
            Ink: the button's text colour at 18%, 520 ms, from the press point.
          </p>
        </div>
      </PlaygroundStage>
      <CodePanel code={code} />
    </div>
  );
}

/** What glass refraction shows outside Chromium, above its scene. */
export const frostedNotice =
  "Liquid refraction needs a Chromium browser. This shows frosted glass.";

/**
 * The glass effects' playground, shared by glass refraction and specular: the Night bus scene in the
 * Glass look with a real header, dialog and floating toolbar, and both effects running for real.
 * Each page starts with its own effect on. Outside Chromium the glass refraction page says why its
 * glass stays frosted.
 */
function GlassPlayground({
  code,
  liquidFirst,
}: ComponentEffectPlaygroundProps & { liquidFirst: boolean }) {
  const [liquid, setLiquid] = useState(liquidFirst);
  const [highlight, setHighlight] = useState(!liquidFirst);
  const [reduced, setReduced] = useState(false);
  // Known once the page runs in the browser: the server can't tell the engine.
  const [refracts, setRefracts] = useState<boolean | undefined>(undefined);
  useEffect(() => setRefracts(refractsHere()), []);
  useEffectWhile(glassRefraction, liquid);
  useEffectWhile(specular, highlight);

  return (
    <div
      data-testid="effect-playground"
      data-liquid={liquid ? "" : undefined}
      data-highlight={highlight ? "" : undefined}
      className="overflow-hidden rounded-card border border-border"
    >
      <div
        data-testid="playground-toolbar"
        className="flex flex-wrap items-center gap-x-3 gap-y-2 border-border border-b p-2"
      >
        <Switch
          size="sm"
          label="Glass refraction on"
          checked={liquid}
          onCheckedChange={setLiquid}
          className="px-1"
        />
        <Switch
          size="sm"
          label="Moving highlight"
          checked={highlight}
          onCheckedChange={setHighlight}
          className="px-1"
        />
        <Switch
          size="sm"
          label="Reduced motion"
          checked={reduced}
          onCheckedChange={setReduced}
          className="px-1"
        />
        <p className="ms-auto px-1 text-muted-foreground text-sm">
          Move the pointer over the glass
        </p>
      </div>
      {liquidFirst && refracts === false ? (
        <p
          data-testid="frosted-notice"
          className="border-border border-b bg-background-sunken px-4 py-2.5 text-muted-foreground text-sm"
        >
          {frostedNotice}
        </p>
      ) : null}
      <GlassEffectScene reduced={reduced} />
      <CodePanel code={code} />
    </div>
  );
}

function GlassRefractionPlayground({ code }: ComponentEffectPlaygroundProps) {
  return <GlassPlayground code={code} liquidFirst />;
}

function SpecularPlayground({ code }: ComponentEffectPlaygroundProps) {
  return <GlassPlayground code={code} liquidFirst={false} />;
}

/** Each component effect's playground, by the effect's name. */
export const componentEffectPlaygrounds: Readonly<
  Record<string, ComponentType<ComponentEffectPlaygroundProps>>
> = {
  ripple: RipplePlayground,
  "glass-refraction": GlassRefractionPlayground,
  specular: SpecularPlayground,
};

/** The playground of the effect called `name`; nothing for an effect without one. */
export function ComponentEffectPlayground({
  name,
  code,
}: ComponentEffectPlaygroundProps & { name: string }) {
  const Playground = componentEffectPlaygrounds[name];
  return Playground ? <Playground code={code} /> : null;
}
