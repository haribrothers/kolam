"use client";

import { Button } from "@internal/ui/components/button";
import { glassRefraction, refractsHere } from "@internal/ui/effects/glass-refraction";
import { ripple } from "@internal/ui/effects/ripple";
import { specular } from "@internal/ui/effects/specular";
import { type ComponentType, useEffect, useState } from "react";
import { AnimationPlayground } from "@/components/live-playground/animation-playground";
import { CodePanel } from "@/components/live-playground/code-panel";
import { usePlaygroundState } from "@/components/live-playground/use-playground-state";
import { useSetupPath } from "@/components/playground-frame/expanded";
import { reducedMotionLine } from "@/lib/effect-page";
import { shareAddress } from "@/lib/live-playground/code";
import type { PlaygroundControl } from "@/lib/live-playground/controls";
import { optionPlaygrounds } from "./component-effect-options";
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
  /** The address of the page it is on, such as `/interactions/ripple`. */
  path: string;
  /** The effect's reduced-motion form, in a sentence or two. */
  reducedMotion: string;
  /** The code that turns the effect on, shown on the Code tab. */
  code: string;
  /** The address this build is served from, for the share comment. */
  siteUrl: string;
  themes: readonly { id: string; name: string }[];
}

/** A switch that turns an effect on in its playground; a prop of no component. */
const effectSwitch = (prop: string, label: string, on: boolean): PlaygroundControl => ({
  prop,
  label,
  control: "toggle",
  default: on,
});

const rippleControls = [effectSwitch("ripple", "Ripple on", true)];

/**
 * Ripple's playground: real buttons to press, with the effect running for real. "Ripple on"
 * installs it and cleans it up. The disabled and the busy button never ripple.
 */
function RipplePlayground({
  path,
  reducedMotion,
  code,
  siteUrl,
  themes,
}: ComponentEffectPlaygroundProps) {
  const setupPath = useSetupPath(path);
  const state = usePlaygroundState({ controls: rippleControls, themes });
  const on = state.applied.ripple === true;
  useEffectWhile(ripple, on);

  return (
    <AnimationPlayground
      title="Ripple"
      path={path}
      attributes={{ "data-testid": "effect-playground", "data-effect-on": on ? "" : undefined }}
      state={state}
      controls={rippleControls}
      themes={themes}
      reducedLine={reducedMotionLine(reducedMotion)}
      hints={[{ id: "hint-press", text: "Press any button on the stage." }]}
      code={
        <CodePanel
          code={code}
          shareAddress={shareAddress(siteUrl, setupPath, state.query)}
          written="nothing"
        />
      }
    >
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
    </AnimationPlayground>
  );
}

/** What glass refraction shows outside Chromium, above its scene. */
export const frostedNotice =
  "Liquid refraction needs a Chromium browser. This shows frosted glass.";

const glassControls = (liquidFirst: boolean) => [
  effectSwitch("refraction", "Glass refraction on", liquidFirst),
  effectSwitch("highlight", "Moving highlight", !liquidFirst),
];
const refractionControls = glassControls(true);
const specularControls = glassControls(false);

/**
 * The glass effects' playground, shared by glass refraction and specular: the Night bus scene in the
 * Glass look with a real header, dialog and floating toolbar, and both effects running for real.
 * Each page starts with its own effect on. Outside Chromium the glass refraction page says why its
 * glass stays frosted.
 */
function GlassPlayground({
  path,
  reducedMotion,
  code,
  siteUrl,
  themes,
  liquidFirst,
}: ComponentEffectPlaygroundProps & { liquidFirst: boolean }) {
  const controls = liquidFirst ? refractionControls : specularControls;
  const setupPath = useSetupPath(path);
  const state = usePlaygroundState({ controls, themes, look: "glass" });
  const liquid = state.applied.refraction === true;
  const highlight = state.applied.highlight === true;
  // Known once the page runs in the browser: the server can't tell the engine.
  const [refracts, setRefracts] = useState<boolean | undefined>(undefined);
  useEffect(() => setRefracts(refractsHere()), []);
  useEffectWhile(glassRefraction, liquid);
  useEffectWhile(specular, highlight);

  return (
    <AnimationPlayground
      title={liquidFirst ? "Glass refraction" : "Specular"}
      path={path}
      attributes={{
        "data-testid": "effect-playground",
        "data-liquid": liquid ? "" : undefined,
        "data-highlight": highlight ? "" : undefined,
      }}
      state={state}
      controls={controls}
      themes={themes}
      reducedLine={reducedMotionLine(reducedMotion)}
      layout="fill"
      hints={[
        { id: "hint-pointer", text: "Move the pointer over the glass." },
        ...(state.view.look === "glass"
          ? []
          : [{ id: "hint-look", text: "Pick the Glass look on Style to see this effect." }]),
      ]}
      notice={
        liquidFirst && refracts === false ? (
          <p
            data-testid="frosted-notice"
            className="border-border border-b bg-background-sunken px-4 py-2.5 text-muted-foreground text-sm"
          >
            {frostedNotice}
          </p>
        ) : null
      }
      code={
        <CodePanel
          code={code}
          shareAddress={shareAddress(siteUrl, setupPath, state.query)}
          written="nothing"
        />
      }
    >
      <GlassEffectScene />
    </AnimationPlayground>
  );
}

function GlassRefractionPlayground(props: ComponentEffectPlaygroundProps) {
  return <GlassPlayground {...props} liquidFirst />;
}

function SpecularPlayground(props: ComponentEffectPlaygroundProps) {
  return <GlassPlayground {...props} liquidFirst={false} />;
}

/** Each component effect's playground, by the effect's name. */
export const componentEffectPlaygrounds: Readonly<
  Record<string, ComponentType<ComponentEffectPlaygroundProps>>
> = {
  ripple: RipplePlayground,
  "glass-refraction": GlassRefractionPlayground,
  specular: SpecularPlayground,
  ...optionPlaygrounds,
};

/** The playground of the effect called `name`; nothing for an effect without one. */
export function ComponentEffectPlayground({
  name,
  ...props
}: ComponentEffectPlaygroundProps & { name: string }) {
  const Playground = componentEffectPlaygrounds[name];
  return Playground ? <Playground {...props} /> : null;
}
