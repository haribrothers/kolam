"use client";

import { Button } from "@internal/ui/components/button";
import { Input } from "@internal/ui/components/input";
import { ScrollArea } from "@internal/ui/components/scroll-area";
import { Switch } from "@internal/ui/components/switch";
import { Toggle } from "@internal/ui/components/toggle";
import { clickBurst } from "@internal/ui/effects/click-burst";
import { edgeBlur } from "@internal/ui/effects/edge-blur";
import { focusGlow } from "@internal/ui/effects/focus-glow";
import { magnetic } from "@internal/ui/effects/magnetic";
import { shine } from "@internal/ui/effects/shine";
import { type CSSProperties, type ReactNode, useEffect } from "react";
import { AnimationPlayground } from "@/components/live-playground/animation-playground";
import { CodePanel } from "@/components/live-playground/code-panel";
import { usePlaygroundState } from "@/components/live-playground/use-playground-state";
import { useSetupPath } from "@/components/playground-frame/expanded";
import { reducedMotionLine } from "@/lib/effect-page";
import { shareAddress } from "@/lib/live-playground/code";
import type { ControlValues, PlaygroundControl } from "@/lib/live-playground/controls";
import type { ComponentEffectPlaygroundProps } from "./component-effect-playgrounds";

/**
 * The playgrounds of the component effects with options: magnetic, shine, focus glow, click
 * burst and edge blur. Each runs the real effect over real components, and each option is the
 * custom property the effect reads, set on the stage, so the code shows the line to add.
 */

interface RunnableEffect {
  install: () => () => void;
}

/** Runs an effect while `on`, the way `ThemeProvider effects` does. */
function useEffectWhile(effect: RunnableEffect, on: boolean) {
  useEffect(() => (on ? effect.install() : undefined), [effect, on]);
}

const toggle = (prop: string, label: string): PlaygroundControl => ({
  prop,
  label,
  control: "toggle",
  default: true,
});
const slider = (
  prop: string,
  label: string,
  value: number,
  min: number,
  max: number,
  step: number,
  unit?: string,
): PlaygroundControl => ({
  prop,
  label,
  control: "slider",
  default: value,
  min,
  max,
  step,
  group: "Options",
  ...(unit ? { unit } : {}),
});
const select = (
  prop: string,
  label: string,
  options: readonly [string, string][],
): PlaygroundControl => ({
  prop,
  label,
  control: "select",
  default: options[0]?.[0] ?? "",
  group: "Options",
  options: options.map(([value, text]) => ({ value, label: text })),
});

const tokens: [string, string][] = [
  ["accent", "Accent"],
  ["foreground", "Foreground"],
  ["chart-1", "Chart 1"],
  ["chart-2", "Chart 2"],
  ["chart-3", "Chart 3"],
  ["chart-4", "Chart 4"],
  ["chart-5", "Chart 5"],
];

/** One option: the control's prop, the custom property it sets and how a value is written. */
interface Option {
  prop: string;
  property: string;
  write: (value: ControlValues[string]) => string;
}
const px = (value: ControlValues[string]) => `${value}px`;
const word = (value: ControlValues[string]) => String(value);
const token = (value: ControlValues[string]) => (value === "white" ? "white" : `var(--${value})`);

/** The custom properties the changed options set, as a style and as the CSS to copy. */
function optionStyles(
  options: readonly Option[],
  controls: readonly PlaygroundControl[],
  values: ControlValues,
) {
  const style: Record<string, string> = {};
  const lines: string[] = [];
  for (const option of options) {
    const control = controls.find((one) => one.prop === option.prop);
    const value = values[option.prop];
    if (!control || value === undefined || value === control.default) continue;
    style[option.property] = option.write(value);
    lines.push(`  ${option.property}: ${option.write(value)};`);
  }
  return { style: style as CSSProperties, css: lines };
}

/** The effect's code, with the options that changed as a rule for the stylesheet. */
const withCss = (code: string, css: readonly string[]) =>
  css.length === 0 ? code : [code, "", "/* app/globals.css */", ":root {", ...css, "}"].join("\n");

interface OptionPlaygroundProps extends ComponentEffectPlaygroundProps {
  title: string;
  effect: RunnableEffect;
  controls: readonly PlaygroundControl[];
  options: readonly Option[];
  hint: string;
  children: ReactNode;
}

function OptionPlayground({
  title,
  effect,
  controls,
  options,
  hint,
  path,
  reducedMotion,
  code,
  siteUrl,
  themes,
  children,
}: OptionPlaygroundProps) {
  const setupPath = useSetupPath(path);
  const state = usePlaygroundState({ controls, themes });
  const on = state.applied.on === true;
  useEffectWhile(effect, on);
  const { style, css } = optionStyles(options, controls, state.applied);
  return (
    <AnimationPlayground
      title={title}
      path={path}
      attributes={{ "data-testid": "effect-playground", "data-effect-on": on ? "" : undefined }}
      state={state}
      controls={controls}
      themes={themes}
      reducedLine={reducedMotionLine(reducedMotion)}
      hints={[{ id: "hint-use", text: hint }]}
      code={
        <CodePanel
          code={withCss(code, css)}
          shareAddress={shareAddress(siteUrl, setupPath, state.query)}
          written="nothing"
        />
      }
    >
      <div data-testid="effect-stage" style={style} className="flex flex-col items-center gap-5">
        {children}
      </div>
    </AnimationPlayground>
  );
}

const busyRow = (
  <div className="flex flex-wrap items-center justify-center gap-3">
    <Button disabled>Delete</Button>
    <Button loading>Saving…</Button>
  </div>
);

const magneticControls = [
  toggle("on", "Magnetic on"),
  select("direction", "Direction", [
    ["toward", "Toward the pointer"],
    ["away", "Away from it"],
  ]),
  slider("reach", "Reach", 24, 8, 64, 4, "px"),
  slider("pull", "Pull", 6, 2, 16, 1, "px"),
];
function MagneticPlayground(props: ComponentEffectPlaygroundProps) {
  return (
    <OptionPlayground
      {...props}
      title="Magnetic"
      effect={magnetic}
      controls={magneticControls}
      options={[
        { prop: "direction", property: "--magnetic-direction", write: word },
        { prop: "reach", property: "--magnetic-reach", write: px },
        { prop: "pull", property: "--magnetic-pull", write: px },
      ]}
      hint="Bring the pointer near a button."
    >
      <div className="flex flex-wrap items-center justify-center gap-4">
        <Button>Get started</Button>
        <Button variant="outline">Book a demo</Button>
        <Toggle variant="outline" aria-label="Bold">
          B
        </Toggle>
      </div>
      {busyRow}
      <p className="text-center text-muted-foreground text-sm">
        Disabled and busy buttons hold still. A touch screen never moves them.
      </p>
    </OptionPlayground>
  );
}

const shineControls = [
  toggle("on", "Shine on"),
  select("color", "Colour", [["white", "White"], ...tokens]),
  select("speed", "Speed", [
    ["slower", "480 ms, --duration-slower"],
    ["slow", "320 ms, --duration-slow"],
    ["loop", "1,600 ms, --duration-loop"],
  ]),
];
function ShinePlayground(props: ComponentEffectPlaygroundProps) {
  return (
    <OptionPlayground
      {...props}
      title="Shine"
      effect={shine}
      controls={shineControls}
      options={[
        { prop: "color", property: "--shine-color", write: token },
        {
          prop: "speed",
          property: "--shine-duration",
          write: (value) => `var(--duration-${value})`,
        },
      ]}
      hint="Hover a primary button, or reach it with Tab."
    >
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Button size="lg">Start free trial</Button>
        <Button>Publish</Button>
        <Button variant="outline" data-shine="">
          Marked with data-shine
        </Button>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Button variant="outline">Cancel</Button>
        <Button disabled>Delete</Button>
        <Button loading>Saving…</Button>
      </div>
      <p className="text-center text-muted-foreground text-sm">
        Only primary buttons shine, once per hover or focus.
      </p>
    </OptionPlayground>
  );
}

const glowControls = [
  toggle("on", "Focus glow on"),
  select("style", "Style", [
    ["glow", "Glow"],
    ["brackets", "Brackets"],
  ]),
  slider("size", "Spread", 6, 2, 16, 1, "px"),
  select("color", "Colour", tokens),
];
function FocusGlowPlayground(props: ComponentEffectPlaygroundProps) {
  return (
    <OptionPlayground
      {...props}
      title="Focus glow"
      effect={focusGlow}
      controls={glowControls}
      options={[
        { prop: "style", property: "--focus-glow-style", write: word },
        { prop: "size", property: "--focus-glow-size", write: px },
        { prop: "color", property: "--focus-glow-color", write: token },
      ]}
      hint="Press Tab to move through the form."
    >
      <form
        className="flex w-72 flex-col gap-3 rounded-card border border-border bg-surface p-5"
        onSubmit={(event) => event.preventDefault()}
      >
        <div className="flex flex-col gap-1.5 text-foreground text-sm">
          <label htmlFor="focus-glow-email">Email</label>
          <Input id="focus-glow-email" type="email" placeholder="asha@saffron.cafe" />
        </div>
        <div className="flex items-center justify-between gap-3 text-foreground text-sm">
          <span id="focus-glow-digest">Send me the weekly digest</span>
          <Switch aria-labelledby="focus-glow-digest" defaultChecked />
        </div>
        <div className="flex gap-2">
          <Button type="submit">Subscribe</Button>
          <Button variant="ghost" type="button">
            Not now
          </Button>
        </div>
      </form>
    </OptionPlayground>
  );
}

const burstControls = [
  toggle("on", "Click burst on"),
  slider("lines", "Lines", 8, 4, 16, 1),
  slider("reach", "Reach", 18, 10, 40, 2, "px"),
  select("color", "Colour", tokens),
];
function ClickBurstPlayground(props: ComponentEffectPlaygroundProps) {
  return (
    <OptionPlayground
      {...props}
      title="Click burst"
      effect={clickBurst}
      controls={burstControls}
      options={[
        { prop: "lines", property: "--click-burst-lines", write: word },
        { prop: "reach", property: "--click-burst-reach", write: px },
        { prop: "color", property: "--click-burst-color", write: token },
      ]}
      hint="Press any button on the stage."
    >
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Button>Add to cart</Button>
        <Button variant="outline">Save for later</Button>
        <Button variant="ghost">Share</Button>
      </div>
      {busyRow}
      <p className="text-center text-muted-foreground text-sm">
        Disabled and busy buttons never burst.
      </p>
    </OptionPlayground>
  );
}

const messages = [
  ["Asha", "The autumn menu proofs are in the folder."],
  ["Ravi", "Can we move the tasting to Thursday?"],
  ["Meera", "Printer says Friday for the cards."],
  ["Asha", "Thursday works. 4 pm?"],
  ["Kabir", "I'll bring the new cups."],
  ["Ravi", "Perfect, see you all then."],
  ["Meera", "Sharing the photos from last week."],
  ["Kabir", "The saffron buns sold out by noon."],
  ["Asha", "Let's double them on Saturday."],
  ["Ravi", "Ordering more flour now."],
];
const blurControls = [
  toggle("on", "Edge blur on"),
  slider("size", "Size", 32, 8, 96, 4, "px"),
  select("edges", "Edges", [
    ["both", "Both"],
    ["start", "Start only"],
    ["end", "End only"],
  ]),
];
function EdgeBlurPlayground(props: ComponentEffectPlaygroundProps) {
  return (
    <OptionPlayground
      {...props}
      title="Edge blur"
      effect={edgeBlur}
      controls={blurControls}
      options={[
        { prop: "size", property: "--edge-blur-size", write: px },
        { prop: "edges", property: "--edge-blur-edges", write: word },
      ]}
      hint="Scroll the messages."
    >
      <div className="w-80 overflow-hidden rounded-card border border-border bg-surface">
        <p className="m-0 border-border border-b px-4 py-2.5 font-semibold text-foreground text-sm">
          Saffron Cafe team
        </p>
        <ScrollArea className="h-64" aria-label="Messages">
          <ul className="m-0 flex list-none flex-col gap-3 p-4">
            {messages.map(([from, text], index) => (
              <li key={index} className="flex flex-col gap-0.5">
                <span className="font-medium text-foreground text-sm">{from}</span>
                <span className="text-muted-foreground text-sm">{text}</span>
              </li>
            ))}
          </ul>
        </ScrollArea>
      </div>
    </OptionPlayground>
  );
}

/** The playgrounds of the component effects with options, by name. */
export const optionPlaygrounds = {
  magnetic: MagneticPlayground,
  shine: ShinePlayground,
  "focus-glow": FocusGlowPlayground,
  "click-burst": ClickBurstPlayground,
  "edge-blur": EdgeBlurPlayground,
} as const;
