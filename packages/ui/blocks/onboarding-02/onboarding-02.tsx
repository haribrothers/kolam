"use client";

import { useState } from "react";
import { Button } from "../../src/button";
import { Card } from "../../src/card";
import { Checkbox } from "../../src/checkbox";
import { Icon } from "../../src/icon";
import { Progress } from "../../src/progress";
import { lumen, type OnboardingStep, type OnboardingTip } from "./sample-data";

export interface Onboarding02Props {
  /** The steps, in order. Without them the block shows its sample content. */
  steps?: OnboardingStep[];
  /** The heading over the steps. */
  title?: string;
  /** A tip on a dark card beside the steps. */
  tip?: OnboardingTip;
  /** Called by "Hide", once the checklist has gone. Remember it, so it stays away. */
  onHide?: () => void;
  /** Called by the tip's button. */
  onTry?: () => void;
  className?: string;
}

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

/**
 * A getting-started checklist: how far someone is, what is left with a link to do it, and a tip.
 * Under 1024 px the tip goes below. On its own it shows sample content; give it `steps` and it
 * shows only what you pass.
 */
export function Onboarding02({ className, onHide, onTry, ...props }: Onboarding02Props) {
  const { steps, title, tip } =
    props.steps === undefined
      ? { ...lumen, ...props, steps: lumen.steps }
      : { ...props, steps: props.steps };
  const [hidden, setHidden] = useState(false);
  if (hidden && !tip) return null;
  return (
    <div
      data-slot="onboarding-02"
      className={`grid gap-6 text-foreground ${hidden ? "" : "lg:grid-cols-[minmax(0,1fr)_22.5rem]"} ${className ?? ""}`}
    >
      {hidden ? null : (
        <Checklist
          steps={steps}
          title={title}
          onHide={() => {
            setHidden(true);
            onHide?.();
          }}
        />
      )}
      {tip ? <Tip tip={tip} onTry={onTry} /> : null}
    </div>
  );
}

function Checklist({
  steps,
  title,
  onHide,
}: {
  steps: OnboardingStep[];
  title: string | undefined;
  onHide: () => void;
}) {
  const open = steps.filter((step) => !step.done);
  const done = steps.length - open.length;
  const minutes = open.reduce((sum, step) => sum + step.minutes, 0);
  const finished = open.length === 0;
  return (
    <Card data-part="checklist" className={`gap-0! ${finished ? "self-start" : ""}`}>
      <div className="flex items-center gap-4">
        <Ring done={done} of={steps.length} />
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold text-base">{finished ? "You’re all set" : title}</h2>
          <p className="text-muted-foreground text-sm">
            {finished
              ? `${plural(steps.length, "step")} done.`
              : `${plural(open.length, "step")} left, about ${plural(minutes, "minute")}`}
          </p>
        </div>
        <Button
          variant={finished ? "outline" : "ghost"}
          className={finished ? undefined : "text-muted-foreground"}
          onClick={onHide}
        >
          Hide
        </Button>
      </div>
      {finished ? null : (
        <ul className="mt-3">
          {steps.map((step) => (
            <li
              key={step.title}
              data-done={step.done ? "" : undefined}
              className="flex min-h-11 items-center gap-3 border-border border-t py-1"
            >
              {/* Only a picture of the state: the step's own action ticks it off. */}
              <span aria-hidden="true" inert className="flex shrink-0">
                <Checkbox
                  checked={step.done}
                  className="rounded-full! [--primary:var(--success)]"
                />
              </span>
              <span
                className={`min-w-0 flex-1 ${step.done ? "text-muted-foreground line-through" : ""}`}
              >
                {step.done ? <span className="sr-only">Done: </span> : null}
                {step.title}
              </span>
              {step.done ? null : (
                <Button
                  variant="link"
                  className="no-underline! hover:underline!"
                  endIcon={<Icon name="arrow-right" />}
                  onClick={step.onAction}
                >
                  {step.action}
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

/** The share of steps done, as a ring around "3/5". */
function Ring({ done, of }: { done: number; of: number }) {
  return (
    <div className="relative flex shrink-0">
      <span className="sr-only">
        {done} of {plural(of, "step")} done
      </span>
      <div aria-hidden="true" data-slot="onboarding-02-ring" className="flex">
        <Progress
          variant="circular"
          value={of === 0 ? 100 : (done / of) * 100}
          className="[--primary:var(--accent)]"
        />
        <span className="absolute inset-0 flex items-center justify-center font-semibold text-foreground text-xs tabular-nums">
          {done}/{of}
        </span>
      </div>
    </div>
  );
}

/** A tip on a card that is dark in light and dark mode alike. */
function Tip({ tip, onTry }: { tip: OnboardingTip; onTry: (() => void) | undefined }) {
  return (
    <Card data-mode="dark" data-part="tip" className="items-start gap-2!">
      <p className="text-muted-foreground text-xs">Tip</p>
      <h2 className="text-pretty font-semibold text-base">{tip.title}</h2>
      <p className="text-pretty text-muted-foreground text-sm">{tip.text}</p>
      <div className="mt-auto pt-4">
        <Button size="sm" onClick={onTry}>
          {tip.action}
        </Button>
      </div>
    </Card>
  );
}
