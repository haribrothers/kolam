"use client";

import { ArcInput } from "@internal/ui/components/arc-input";
import { Button } from "@internal/ui/components/button";
import { Dial } from "@internal/ui/components/dial";
import { DismissEffect } from "@internal/ui/components/dismiss-effect";
import { IconToggle } from "@internal/ui/components/icon-toggle";
import { KolamStatus } from "@internal/ui/components/kolam-status";
import { PulliLoader } from "@internal/ui/components/pulli-loader";
import { SecretReveal } from "@internal/ui/components/secret-reveal";
import { SendFlight } from "@internal/ui/components/send-flight";
import { SlideToConfirm } from "@internal/ui/components/slide-to-confirm";
import { UndoAction } from "@internal/ui/components/undo-action";
import { WheelPicker } from "@internal/ui/components/wheel-picker";
import { type ComponentProps, type ReactNode, useState } from "react";
import type { ControlValues } from "@/lib/live-playground/controls";

/**
 * The feedback and controls items as their playgrounds show them, with the control values
 * applied. The values come from controls generated from each item's props, which the registry
 * build checked, so each spread has the types its props take.
 */
type Sample = (values: ControlValues) => ReactNode;
const props = <T,>(values: ControlValues) => values as unknown as T;
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

// Two weeks, so a turn of five from the default still has days on both sides of the choice.
const days = [
  "Mon 16",
  "Tue 17",
  "Wed 18",
  "Thu 19",
  "Fri 20",
  "Sat 21",
  "Sun 22",
  "Mon 23",
  "Tue 24",
  "Wed 25",
  "Thu 26",
  "Fri 27",
  "Sat 28",
  "Sun 29",
];
/** A sample key: made up, and it looks like one. */
const sampleKey = "sk_live_51Kx7Qm2NcR8vT4pLw9";

function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`flex w-96 max-w-full flex-col gap-4 rounded-card border border-border bg-surface p-5 ${className}`}
    >
      {children}
    </div>
  );
}

/** The action a slide or a Send button runs: it takes a moment, then succeeds. */
const pay = () => wait(1400);

/** An undo bar that can be shown again once it has gone. */
function UndoSample({ values }: { values: ControlValues }) {
  const [round, setRound] = useState(0);
  const [gone, setGone] = useState(false);
  const again = () => {
    setGone(false);
    setRound((count) => count + 1);
  };
  return (
    <div className="flex flex-col items-center gap-3">
      {gone ? (
        <Button variant="outline" size="sm" onClick={again}>
          Delete it again
        </Button>
      ) : (
        <UndoAction
          key={`${round} ${values.duration}`}
          {...props<ComponentProps<typeof UndoAction>>(values)}
          onUndo={() => setGone(true)}
          onExpire={() => setGone(true)}
        />
      )}
    </div>
  );
}

/** A note that goes with the chosen effect, and comes back for another go. */
function DismissSample({ values }: { values: ControlValues }) {
  const [round, setRound] = useState(0);
  const [gone, setGone] = useState(false);
  return gone ? (
    <Button
      variant="outline"
      size="sm"
      onClick={() => {
        setGone(false);
        setRound((count) => count + 1);
      }}
    >
      Bring it back
    </Button>
  ) : (
    <DismissEffect
      key={round}
      {...props<ComponentProps<typeof DismissEffect>>(values)}
      onDismissed={() => setGone(true)}
    >
      <Card>
        <div className="flex flex-col gap-1">
          <p className="m-0 font-medium text-foreground">Draft: Pongal kolam set</p>
          <p className="m-0 text-muted-foreground text-sm">Six patterns, saved two days ago.</p>
        </div>
        <Button variant="outline" size="sm" className="self-start" data-dismiss="">
          Discard draft
        </Button>
      </Card>
    </DismissEffect>
  );
}

function WheelSample({ values }: { values: ControlValues }) {
  const [day, setDay] = useState(days[2] ?? "");
  return (
    <Card className="items-center">
      <WheelPicker
        {...props<Omit<ComponentProps<typeof WheelPicker>, "options">>(values)}
        options={days}
        value={day}
        onValueChange={setDay}
      />
      <p className="m-0 text-muted-foreground text-sm" aria-hidden="true">
        Booking for {day}
      </p>
    </Card>
  );
}

export const interactionSamples: Readonly<Record<string, Sample>> = {
  "slide-to-confirm": (values) => (
    <SlideToConfirm {...props<ComponentProps<typeof SlideToConfirm>>(values)} onConfirm={pay} />
  ),
  "kolam-status": (values) => (
    <Card className="w-80 flex-row items-center">
      <KolamStatus {...props<ComponentProps<typeof KolamStatus>>(values)} />
      <span className="font-medium text-foreground text-sm" aria-hidden="true">
        Publishing theme
      </span>
    </Card>
  ),
  "pulli-loader": (values) => (
    <PulliLoader {...props<ComponentProps<typeof PulliLoader>>(values)} delay={0} />
  ),
  "undo-action": (values) => <UndoSample values={values} />,
  "icon-toggle": (values) => (
    <Card className="w-80 flex-row items-center justify-between">
      <span className="font-medium text-foreground text-sm">Margazhi dots, by Priya</span>
      <IconToggle {...props<ComponentProps<typeof IconToggle>>(values)} />
    </Card>
  ),
  "send-flight": (values) => (
    <Card>
      <p className="m-0 text-muted-foreground text-sm">To: Lakshmi · Re: Saturday's kolam class</p>
      <SendFlight
        {...props<ComponentProps<typeof SendFlight>>(values)}
        onSend={pay}
        className="self-end"
      />
    </Card>
  ),
  "dismiss-effect": (values) => <DismissSample values={values} />,
  "wheel-picker": (values) => <WheelSample values={values} />,
  dial: (values) => <Dial {...props<ComponentProps<typeof Dial>>(values)} />,
  "secret-reveal": (values) => (
    <Card>
      <SecretReveal {...props<ComponentProps<typeof SecretReveal>>(values)} value={sampleKey} />
    </Card>
  ),
  "arc-input": (values) => (
    <Card className="items-center text-center">
      <p className="m-0 font-display text-2xl text-foreground">Welcome in</p>
      <ArcInput {...props<ComponentProps<typeof ArcInput>>(values)} placeholder="Type your name" />
    </Card>
  ),
};
