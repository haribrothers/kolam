"use client";

import { Badge } from "@internal/ui/components/badge";
import { Button } from "@internal/ui/components/button";
import { CopyButton } from "@internal/ui/components/copy-button";
import { RadioGroup, RadioGroupItem } from "@internal/ui/components/radio-group";
import { Slider } from "@internal/ui/components/slider";
import { Switch } from "@internal/ui/components/switch";
import { Toast } from "@internal/ui/components/toast";
import { focusRing } from "@internal/ui/system/control";
import {
  Motion,
  MotionConfig,
  type MotionPreset,
  motionPresets,
  useReducedMotion,
} from "@kolamui/motion";
import { tokens } from "@kolamui/tokens";
import Link from "next/link";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { Loop } from "@/components/docs/motion-tiles";
import { presetGalleryHref } from "@/lib/motion-docs";
import {
  durationMs,
  galleryPresets,
  type PlaygroundEase,
  presetGroups,
  presetGroupTitles,
} from "@/lib/motion-gallery";
import {
  changedProps,
  copiedCode,
  cssCode,
  defaultSettings,
  durationLabel,
  durationStep,
  easeCurve,
  easePath,
  loopNote,
  type PlaygroundPreset,
  type PlaygroundSettings,
  playgroundEases,
  playgroundPreset,
  reactCode,
  reducedNote,
  type Side,
  sampleToast,
  sideLabels,
  sides,
  springHint,
} from "@/lib/motion-playground";
import { CodeView } from "./code-view";
import "@kolamui/motion/styles.css";

/** How long an exit leaves the toast gone before it shows again. */
const exitPause = durationMs(tokens, "duration-tick");

const sectionTitle = "font-semibold text-foreground text-sm";
const groupTitle = "overline text-muted-foreground";

/** The five rows stagger-list and collapse play on. */
const rows = ["Theme published", "Tokens synced", "Preview deployed", "Docs updated", "Team told"];

function Row({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-3 rounded-control border border-border bg-surface px-3 py-2 text-foreground text-sm">
      <span className="size-2 shrink-0 rounded-full bg-success" aria-hidden="true" />
      {label}
    </div>
  );
}

/**
 * What the preset plays on: the sample toast, a five-row list or the kolam logo line. `play`
 * remounts it, so each play starts from the beginning and the toast never stacks.
 */
function Stage({
  settings,
  play,
  onExitEnd,
  resting,
}: {
  settings: PlaygroundSettings;
  play: number;
  onExitEnd: () => void;
  resting: boolean;
}) {
  const { preset } = settings;
  const changed = changedProps(settings);
  const motionProps = {
    preset: preset.name as MotionPreset,
    duration: changed.duration,
    ease: changed.ease,
    ...(changed.side ? { [changed.side.prop]: changed.side.value } : {}),
    "data-testid": "playground-subject",
    "data-playing": "",
  };
  const toast = (className?: string) => (
    <Toast title={sampleToast.title} description={sampleToast.description} className={className} />
  );

  if (preset.subject === "list") {
    const list = rows.map((label) => <Row key={label} label={label} />);
    return preset.name === "collapse" ? (
      <Motion key={play} {...motionProps} className="w-72">
        <div className="flex flex-col gap-2">{list}</div>
      </Motion>
    ) : (
      <Motion key={play} {...motionProps} className="flex w-72 flex-col gap-2">
        {list}
      </Motion>
    );
  }
  if (preset.subject === "logo") {
    // The logo line is drawn at a fixed time, so the slider's value is what plays.
    return (
      <Motion key={play} {...motionProps} duration={settings.duration} className="[&_svg]:size-40">
        <Loop />
      </Motion>
    );
  }
  if (resting) {
    return (
      <div data-testid="playground-subject" className="w-90 max-w-full">
        {toast()}
      </div>
    );
  }
  if (preset.name === "flip") {
    return (
      <Motion key={play} {...motionProps} className="w-90 max-w-full">
        {toast()}
        <Toast title="kolam-turmeric" description="Live on your site since today." />
      </Motion>
    );
  }
  // highlight flashes the background behind the toast, so the toast lets it show through.
  const highlight = preset.name === "highlight";
  return (
    <Motion
      key={play}
      {...motionProps}
      className={`block w-90 max-w-full rounded-overlay ${highlight ? "bg-popover" : ""}`}
      onAnimationEnd={(event) => {
        if (preset.group === "exit" && event.target === event.currentTarget) onExitEnd();
      }}
    >
      {toast(highlight ? "bg-transparent" : undefined)}
    </Motion>
  );
}

/** A small drawing of an easing curve, from its token. */
function Curve({ ease }: { ease: PlaygroundEase }) {
  const size = 32;
  return (
    <svg
      viewBox={`-2 -2 ${size + 4} ${size + 4}`}
      aria-hidden="true"
      focusable={false}
      className="h-8 w-12 overflow-visible"
      data-ease={ease}
    >
      <path
        d={easePath(easeCurve(tokens, ease), size)}
        className="fill-none stroke-accent"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function Note({ children, testId }: { children: ReactNode; testId: string }) {
  return (
    <p className="text-muted-foreground text-sm" data-testid={testId}>
      {children}
    </p>
  );
}

/**
 * The motion playground: pick a preset, change its duration and easing, watch it replay on the
 * sample toast, and copy the matching JSX and CSS.
 */
export function MotionPlayground() {
  const presets = useMemo(
    () => galleryPresets(motionPresets, tokens).map((preset) => playgroundPreset(preset, tokens)),
    [],
  );
  const byName = useMemo(() => new Map(presets.map((p) => [p.name, p])), [presets]);
  const first = byName.get("fade-up") as PlaygroundPreset;
  const [settings, setSettings] = useState<PlaygroundSettings>(() => defaultSettings(first));
  const [play, setPlay] = useState(0);
  const [resting, setResting] = useState(false);
  const [forceReduced, setForceReduced] = useState(false);
  // Set once the page answers input, after it has read ?preset.
  const [ready, setReady] = useState(false);
  const systemReduced = useReducedMotion();
  const reduced = forceReduced || systemReduced;
  const { preset } = settings;

  // A gallery card opens the playground with ?preset=<name>.
  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get("preset");
    const found = wanted ? byName.get(wanted) : undefined;
    if (found) setSettings(defaultSettings(found));
    setReady(true);
  }, [byName]);

  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  /** Any change plays the preview again, once. */
  const replay = () => {
    clearTimeout(timer.current);
    setResting(false);
    setPlay((count) => count + 1);
  };
  const change = (next: Partial<PlaygroundSettings>) => {
    setSettings((current) => ({ ...current, ...next }));
    replay();
  };
  const pickPreset = (name: string) => {
    const next = byName.get(name);
    if (!next) return;
    setSettings(defaultSettings(next));
    replay();
    window.history.replaceState(null, "", `${window.location.pathname}?preset=${name}`);
  };
  // An exit plays the toast leaving, then shows it again a moment later.
  const onExitEnd = () => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setResting(true), exitPause);
  };

  const react = reactCode(settings);
  const css = cssCode(settings, tokens);

  return (
    <div className="flex min-h-dvh flex-col" data-ready={ready ? "" : undefined}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-border border-b px-4 py-3">
        <Link
          href={presetGalleryHref}
          aria-label="Back to the motion presets"
          className={`inline-flex size-9 items-center justify-center rounded-control text-foreground hover:bg-hover pointer-coarse:size-touch-min ${focusRing}`}
        >
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            focusable={false}
            className="size-5 fill-none stroke-current rtl:-scale-x-100"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M20 12H4m6-6-6 6 6 6" />
          </svg>
        </Link>
        <h1 className="font-semibold text-foreground text-lg">Motion playground</h1>
        <span className="text-muted-foreground text-sm">{presets.length} presets</span>
        <div className="ms-auto flex flex-wrap items-center gap-3">
          <Switch
            size="sm"
            label="Reduced motion"
            checked={forceReduced}
            onCheckedChange={(on) => {
              setForceReduced(on);
              replay();
            }}
          />
          <Button variant="outline" size="sm" onClick={replay}>
            Replay
          </Button>
          <CopyButton value={copiedCode(settings, tokens)} label="Copy code" />
        </div>
      </div>

      <div className="grid flex-1 lg:grid-cols-[22rem_minmax(0,1fr)_minmax(0,26rem)]">
        <div className="flex flex-col gap-6 border-border p-5 lg:border-e">
          <section className="flex flex-col gap-3" aria-labelledby="playground-preset">
            <h2 id="playground-preset" className={sectionTitle}>
              Preset
            </h2>
            <RadioGroup
              aria-labelledby="playground-preset"
              value={preset.name}
              onValueChange={pickPreset}
              className="gap-4"
            >
              {presetGroups.map((group) => (
                <div key={group} className="flex flex-col gap-1.5" data-group={group}>
                  <p className={groupTitle}>{presetGroupTitles[group]}</p>
                  <div className="grid grid-cols-2 gap-x-3 gap-y-1">
                    {presets
                      .filter((item) => item.group === group)
                      .map((item) => (
                        <RadioGroupItem
                          key={item.name}
                          value={item.name}
                          label={
                            <span className="inline-flex items-center gap-2">
                              <span className="font-mono">{item.name}</span>
                              {item.depth ? (
                                <Badge variant="accent" size="sm">
                                  3D
                                </Badge>
                              ) : null}
                            </span>
                          }
                        />
                      ))}
                  </div>
                </div>
              ))}
            </RadioGroup>
          </section>

          {preset.side ? (
            <section className="flex flex-col gap-2" aria-labelledby="playground-side">
              <h2 id="playground-side" className={sectionTitle}>
                {preset.side.prop === "from" ? "From" : "To"}
              </h2>
              <RadioGroup
                aria-labelledby="playground-side"
                orientation="horizontal"
                value={settings.side}
                onValueChange={(side) => change({ side: side as Side })}
              >
                {sides.map((side) => (
                  <RadioGroupItem key={side} value={side} label={sideLabels[side]} />
                ))}
              </RadioGroup>
            </section>
          ) : null}

          <section className="flex flex-col gap-3" aria-labelledby="playground-duration">
            <div className="flex items-baseline justify-between">
              <h2 id="playground-duration" className={sectionTitle}>
                Duration
              </h2>
              <span
                className="font-mono text-muted-foreground text-sm"
                data-testid="duration-label"
              >
                {preset.spring ? "—" : durationLabel(settings.duration)}
              </span>
            </div>
            <Slider
              aria-labelledby="playground-duration"
              min={preset.min}
              max={preset.max}
              step={durationStep}
              value={settings.duration}
              disabled={preset.spring}
              format={{ style: "unit", unit: "millisecond", unitDisplay: "short" }}
              onValueChange={(value) =>
                change({ duration: Array.isArray(value) ? (value[0] ?? 0) : value })
              }
            />
          </section>

          <section className="flex flex-col gap-3" aria-labelledby="playground-easing">
            <h2 id="playground-easing" className={sectionTitle}>
              Easing
            </h2>
            <RadioGroup
              aria-labelledby="playground-easing"
              variant="cards"
              orientation="horizontal"
              value={settings.ease ?? ""}
              disabled={preset.spring}
              onValueChange={(ease) => change({ ease: ease as PlaygroundEase })}
              className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4"
            >
              {playgroundEases.map((ease) => (
                <RadioGroupItem
                  key={ease}
                  value={ease}
                  data-ease-card={ease}
                  className="min-w-0 flex-col items-center gap-1 p-2"
                  label={
                    <span className="flex flex-col items-center gap-1 font-mono text-xs">
                      <Curve ease={ease} />
                      {ease}
                    </span>
                  }
                />
              ))}
            </RadioGroup>
          </section>

          {preset.spring ? <Note testId="spring-hint">{springHint}</Note> : null}
          {preset.loops ? <Note testId="loop-note">{loopNote}</Note> : null}
          {reduced ? <Note testId="reduced-note">{reducedNote(tokens)}</Note> : null}
        </div>

        <div
          data-testid="playground-stage"
          className="flex min-h-80 items-center justify-center overflow-hidden bg-[radial-gradient(var(--border)_1px,transparent_1px)] bg-background-sunken bg-size-[16px_16px] p-8"
        >
          <MotionConfig reducedMotion={forceReduced ? "always" : "user"}>
            <Stage settings={settings} play={play} onExitEnd={onExitEnd} resting={resting} />
          </MotionConfig>
        </div>

        <div className="flex min-w-0 flex-col gap-4 bg-code-surface p-5" data-testid="code-panel">
          <CodeView title="React" code={react} language="tsx" />
          <CodeView title="CSS only" code={css} language="css" />
          <p className="font-mono text-code-comment text-xs">
            {"// Only changed options are written."}
          </p>
        </div>
      </div>
    </div>
  );
}
