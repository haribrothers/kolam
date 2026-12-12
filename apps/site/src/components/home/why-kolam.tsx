"use client";

import { Avatar, AvatarGroup } from "@internal/ui/components/avatar";
import { Badge } from "@internal/ui/components/badge";
import { Button } from "@internal/ui/components/button";
import { Card } from "@internal/ui/components/card";
import { Checkbox } from "@internal/ui/components/checkbox";
import { Input } from "@internal/ui/components/input";
import { Progress } from "@internal/ui/components/progress";
import { SegmentedControl } from "@internal/ui/components/segmented-control";
import { Select, SelectItem } from "@internal/ui/components/select";
import { Slider } from "@internal/ui/components/slider";
import { Switch } from "@internal/ui/components/switch";
import { type Primitives, PrimitivesProvider } from "@internal/ui/primitives";
import { focusRing } from "@internal/ui/system/control";
import Link from "next/link";
import {
  type CSSProperties,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { agentDemo, homeLinks, updateDemo, whyKolam } from "./content";
import { durationToken, MotionScope, useMotionAllowed, useOnScreen } from "./motion";
import { caption, eyebrow, section, sectionTitle, wrap } from "./styles";

/** The looks the looks tile cycles through, in order. */
export const cycledLooks = ["flat", "glass", "brutal"] as const;
type Look = (typeof cycledLooks)[number];
const lookNames: Record<Look, string> = { flat: "Flat", glass: "Glass", brutal: "Brutal" };

/**
 * Steps through `count` values every `every` loop cycles while `ref` is on screen, motion is
 * allowed and no one has chosen; a choice stops it for good.
 */
function useCycle(ref: React.RefObject<Element | null>, count: number, every: number) {
  const [index, setIndex] = useState(0);
  const [chosen, setChosen] = useState(false);
  const onScreen = useOnScreen(ref);
  const motionAllowed = useMotionAllowed();
  const playing = !chosen && onScreen === true && motionAllowed;
  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(
      () => setIndex((value) => (value + 1) % count),
      durationToken("--duration-loop", 1600) * every,
    );
    return () => clearTimeout(timer);
  }, [playing, count, every, index]);
  const choose = (value: number) => {
    setChosen(true);
    setIndex(value);
  };
  return { index, choose, playing, chosen };
}

function Cell({
  id,
  title,
  body,
  className = "",
  children,
}: {
  id: string;
  title: string;
  body: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      data-slot="why-cell"
      data-cell={id}
      className={`relative flex min-w-0 flex-col overflow-hidden bg-background ${className}`}
    >
      <p className={caption}>
        <b>{title}</b> {body}
      </p>
      {children}
    </div>
  );
}

/** The app fragment the looks tile restyles: the same markup in every look. */
function LookSample() {
  return (
    <div className="relative grid h-full content-center gap-4 p-5 text-foreground md:grid-cols-[minmax(0,21.25rem)_minmax(0,15.625rem)] md:p-7">
      <Card padding="md" className="gap-0 self-start">
        <span className="font-semibold text-base">Invite your team</span>
        <span className="mt-1 text-[0.8125rem] text-muted-foreground leading-[1.45]">
          They'll get an email with a link to join Acme.
        </span>
        <span className="mt-4 flex gap-2">
          <Input size="sm" readOnly value="asha@acme.co" aria-label="Email" className="flex-1" />
          <Select size="sm" value="editor" aria-label="Role">
            <SelectItem value="editor">Editor</SelectItem>
          </Select>
        </span>
        <span className="mt-4 flex justify-end gap-2">
          <Button size="sm" variant="ghost">
            Copy link
          </Button>
          <Button size="sm">Send invite</Button>
        </span>
      </Card>
      <div className="grid content-start gap-3">
        <Card padding="sm" className="flex-row items-center justify-between gap-3">
          <span>
            <span className="block font-medium text-[0.8125rem]">Weekly digest</span>
            <span className="block whitespace-nowrap text-muted-foreground text-xs">
              Every Monday at 9:00
            </span>
          </span>
          <Switch checked aria-label="Weekly digest" />
        </Card>
        <Card padding="sm" className="flex-row items-center justify-between gap-3">
          <AvatarGroup size="sm">
            <Avatar name="Asha Kumar" seed="AK" />
            <Avatar name="Ravi Shah" seed="RS" />
            <Avatar name="Meera Iyer" seed="MI" />
          </AvatarGroup>
          <Badge variant="accent" className="rounded-full">
            3 editing
          </Badge>
        </Card>
        <Card padding="sm" className="gap-2.5">
          <span className="flex justify-between text-[0.8125rem]">
            <span className="font-medium">Uploading logo.svg</span>
            <span className="text-muted-foreground text-xs">64%</span>
          </span>
          <Progress value={64} size="sm" aria-label="Uploading logo.svg" />
        </Card>
      </div>
      <Card padding="sm" className="flex-row flex-wrap items-center gap-x-5 gap-y-3 md:col-span-2">
        <SegmentedControl
          size="sm"
          aria-label="Billing"
          value="monthly"
          options={[
            { value: "monthly", label: "Monthly" },
            { value: "yearly", label: "Yearly" },
          ]}
        />
        <span className="flex items-baseline gap-2 font-semibold text-[0.9375rem]">
          Pro <span className="font-normal text-muted-foreground text-xs">$24 per seat</span>
        </span>
        <Button size="sm" className="md:ms-auto">
          Upgrade
        </Button>
      </Card>
    </div>
  );
}

/**
 * "One API, five looks.": the same fragment cycles Flat, Glass and Brutal every few seconds with
 * the real look styles, until someone picks one. With reduced motion it stays on Flat.
 */
function LooksCell() {
  const ref = useRef<HTMLDivElement>(null);
  const cycle = useCycle(ref, cycledLooks.length, 1.75);
  const look = cycledLooks[cycle.index] ?? "flat";
  return (
    <Cell id="looks" {...whyKolam.looks} className="lg:row-span-2">
      <div ref={ref} className="px-5 pt-4 md:px-6 md:pt-5">
        <SegmentedControl
          aria-label="Look"
          className="w-60"
          fullWidth
          value={look}
          onValueChange={(value) => cycle.choose(cycledLooks.indexOf(value as Look))}
          options={cycledLooks.map((value) => ({ value, label: lookNames[value] }))}
        />
      </div>
      <div
        data-slot="looks-stage"
        data-cycling={cycle.playing ? "" : undefined}
        data-look={look}
        aria-hidden="true"
        inert
        className="relative ms-5 mt-4 flex-1 overflow-hidden rounded-ss-2xl border-border border-s border-t md:ms-6 md:mt-5"
        style={{ background: "var(--look-backdrop, var(--background-sunken))" }}
      >
        <LookSample />
      </div>
      <p className="sr-only" aria-live="polite">
        {cycle.chosen ? `Showing the ${lookNames[look]} look.` : ""}
      </p>
    </Cell>
  );
}

/** "Update without losing your edits.": the command, then its output wiping in line by line. */
function UpdateCell() {
  const lines = [
    { text: `$ ${updateDemo.command}`, tone: "command" },
    ...updateDemo.output.map((line) => ({
      text: line.tone === "success" ? `✔ ${line.text}` : line.text,
      tone: line.tone,
    })),
  ];
  return (
    <Cell id="update" {...whyKolam.update}>
      <div className="relative mt-5 min-h-48 flex-1 md:mt-9 md:min-h-0">
        <ol
          data-slot="update-terminal"
          aria-label="Update transcript"
          className="absolute start-5 end-0 top-0 -bottom-15 rounded-ss-xl bg-code-surface px-5 py-4.5 font-mono text-[0.75rem] text-code-text leading-[1.75] md:start-6 md:text-[0.8125rem]"
        >
          {lines.map((line, index) => (
            <li
              key={line.text}
              data-line={index}
              style={{ "--line": index } as CSSProperties}
              className={`home-line flex gap-2.5 whitespace-nowrap ${line.tone === "comment" ? "ps-[calc(1ch+0.625rem)] text-code-comment" : line.tone === "plain" ? "ps-[calc(1ch+0.625rem)]" : ""}`}
            >
              {line.tone === "command" ? (
                <>
                  <span className="text-code-comment">$</span>
                  <span className="text-code-text">{updateDemo.command}</span>
                </>
              ) : line.tone === "success" ? (
                <>
                  <span className="text-code-success">✔</span>
                  <span>{line.text.slice(2)}</span>
                </>
              ) : (
                line.text
              )}
            </li>
          ))}
        </ol>
      </div>
    </Cell>
  );
}

/** "Ready for your coding agent.": a request, then the three Kolam tool calls, one after another. */
function AgentCell() {
  return (
    <Cell id="agent" {...whyKolam.agent}>
      <div data-slot="agent-demo" className="@container relative mt-4 min-h-52 flex-1 md:min-h-0">
        <div className="absolute start-5 end-0 top-0 flex flex-col gap-2 md:start-6">
          <p className="me-5 self-end md:me-6 rounded-card rounded-ee-xs bg-muted px-3 py-1.5 text-foreground text-xs md:text-[0.8125rem]">
            {agentDemo.request}
          </p>
          <ol className="overflow-hidden rounded-s-xl border border-border border-e-0 bg-surface">
            {agentDemo.calls.map((call, index) => (
              <li
                key={call.tool}
                data-step={index + 1}
                className="home-step flex h-10 items-center gap-2.5 whitespace-nowrap border-border border-b px-3.5 font-mono text-xs last:border-b-0"
              >
                <span className="rounded-badge bg-accent-subtle px-1.5 py-0.5 font-medium text-accent-text">
                  {call.tool}
                </span>
                <span className="text-muted-foreground @max-[28rem]:hidden">{call.input}</span>
                <span className="ms-auto flex shrink-0 items-center gap-1.5 font-sans text-muted-foreground">
                  {call.result}
                  <span className="text-success-text">✔</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </Cell>
  );
}

const primitiveNames: Record<Primitives, string> = { "base-ui": "Base UI", radix: "Radix" };
const primitiveOrder: Primitives[] = ["base-ui", "radix"];
/** The controls the focus ring visits, in Tab order. */
const stops = ["save", "notify", "remember", "billing", "volume"] as const;

/**
 * "Accessible by default.": a focus ring travels across a row of real controls, and the Base UI /
 * Radix switch alternates every 4 seconds, re-rendering the controls on that primitive with the
 * same look, until someone chooses. With reduced motion the ring rests on the second control.
 */
function AccessibleStrip() {
  const ref = useRef<HTMLDivElement>(null);
  const controls = useRef<HTMLDivElement>(null);
  const cycle = useCycle(ref, primitiveOrder.length, 2.5);
  const primitives = primitiveOrder[cycle.index] ?? "base-ui";
  const onScreen = useOnScreen(ref);
  const motionAllowed = useMotionAllowed();
  const travelling = onScreen === true && motionAllowed;
  const [stop, setStop] = useState(1);
  const [ring, setRing] = useState<{ x: number; y: number; w: number; h: number } | null>(null);

  useEffect(() => {
    if (!travelling) return;
    const timer = setTimeout(
      () => setStop((value) => (value + 1) % stops.length),
      durationToken("--duration-loop", 1600) * 0.5625,
    );
    return () => clearTimeout(timer);
  }, [travelling, stop]);

  // The ring is measured around its control after every move or re-render.
  useLayoutEffect(() => {
    void primitives;
    const box = controls.current;
    const target = box?.querySelector<HTMLElement>(`[data-stop="${stops[stop]}"]`);
    if (!box || !target) return;
    const outer = box.getBoundingClientRect();
    const rect = target.getBoundingClientRect();
    setRing({ x: rect.left - outer.left, y: rect.top - outer.top, w: rect.width, h: rect.height });
  }, [stop, primitives]);

  return (
    <Cell id="a11y" {...whyKolam.a11y} className="lg:col-span-2">
      <div
        ref={ref}
        className="flex flex-1 flex-col items-start gap-5 px-5 pt-6 pb-6 md:px-6 lg:flex-row lg:items-center lg:justify-between lg:pt-4"
      >
        <PrimitivesProvider value={primitives}>
          <div
            ref={controls}
            data-slot="a11y-controls"
            data-primitives={primitives}
            aria-hidden="true"
            inert
            className="relative grid grid-cols-[auto_auto] items-center gap-x-5 gap-y-3.5 lg:flex lg:gap-7"
          >
            <span data-stop="save" className="inline-flex">
              <Button className="whitespace-nowrap">Save changes</Button>
            </span>
            <span data-stop="notify" className="inline-flex px-1 py-1.5">
              <Switch checked label="Notify me" />
            </span>
            <span data-stop="remember" className="inline-flex px-1 py-1.5">
              <Checkbox checked={stop >= 2} label="Remember me" />
            </span>
            <span data-stop="billing" className="inline-flex">
              <Select value="monthly" aria-label="Billing">
                <SelectItem value="monthly">Monthly</SelectItem>
              </Select>
            </span>
            <span data-stop="volume" className="col-span-2 inline-flex w-36 py-3">
              <Slider aria-label="Volume" value={[62]} />
            </span>
            {ring ? (
              <span
                data-slot="focus-travel"
                className="home-ring pointer-events-none absolute start-0 top-0 rounded-[calc(var(--radius-control)+2px)] shadow-focus-ring"
                style={{
                  translate: `${ring.x}px ${ring.y}px`,
                  width: ring.w,
                  height: ring.h,
                }}
              />
            ) : null}
          </div>
        </PrimitivesProvider>
        <SegmentedControl
          size="sm"
          aria-label="Primitive"
          value={primitives}
          onValueChange={(value) => cycle.choose(primitiveOrder.indexOf(value as Primitives))}
          options={primitiveOrder.map((value) => ({ value, label: primitiveNames[value] }))}
        />
        <p className="sr-only" aria-live="polite">
          {cycle.chosen ? `The controls, rendered on ${primitiveNames[primitives]}.` : ""}
        </p>
      </div>
    </Cell>
  );
}

/** "Why Kolam": four proofs in a ruled grid, then the one link to the migration guide. */
export function WhyKolam() {
  return (
    <MotionScope as="section" aria-labelledby="why-title" className={section}>
      <div className={wrap}>
        <div className="mb-7 md:mb-10">
          <p className={eyebrow}>{whyKolam.eyebrow}</p>
          <h2 id="why-title" className={sectionTitle}>
            {whyKolam.title}
          </h2>
        </div>
        <div
          data-slot="why-grid"
          className="grid gap-px overflow-hidden rounded-2xl border border-border bg-border lg:grid-cols-[7fr_5fr] lg:grid-rows-[18.75rem_18.75rem_minmax(14.375rem,auto)]"
        >
          <LooksCell />
          <UpdateCell />
          <AgentCell />
          <AccessibleStrip />
        </div>
        <p className="mt-6 md:text-center">
          <Link
            href={homeLinks.migrate}
            className={`inline-flex min-h-touch-min items-center rounded-badge font-medium text-accent-text text-sm underline-offset-4 hover:underline md:min-h-0 md:text-[0.9375rem] pointer-coarse:md:min-h-touch-min ${focusRing}`}
          >
            Coming from shadcn/ui? Migrate in one command →
          </Link>
        </p>
      </div>
    </MotionScope>
  );
}
