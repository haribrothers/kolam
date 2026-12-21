"use client";

import { Button } from "@internal/ui/components/button";
import { HoldToConfirm } from "@internal/ui/components/hold-to-confirm";
import { PetalBurst, type PetalBurstHandle } from "@internal/ui/components/petal-burst";
import { RangoliBloom, type RangoliBloomHandle } from "@internal/ui/components/rangoli-bloom";
import { SwipeActions } from "@internal/ui/components/swipe-actions";
import { type ComponentProps, type ReactNode, useEffect, useRef, useState } from "react";
import type { ControlValues } from "@/lib/live-playground/controls";

/**
 * The rangoli bloom, petal burst, hold to confirm and swipe actions as their playgrounds show
 * them, with the control values applied. The values come from controls generated from each item's
 * props, which the registry build checked, so each spread has the types its props take.
 */
type Sample = (values: ControlValues) => ReactNode;
const props = <T,>(values: ControlValues) => values as unknown as T;

function Card({ children }: { children: ReactNode }) {
  return (
    <div className="flex w-80 max-w-full flex-col items-center gap-3 rounded-card border border-border bg-surface p-8 text-center">
      {children}
    </div>
  );
}

/** Room round the button for the rangoli at each size, so no petal reaches the card's words. */
const bloomRoom: Record<string, string> = { sm: "h-32", md: "h-48", lg: "h-68" };

/** A first publish: the rangoli opens round the button, once as the settings change and on each press. */
function Bloom({ values }: { values: ControlValues }) {
  const bloom = useRef<RangoliBloomHandle>(null);
  const [said, setSaid] = useState("");
  const settings = JSON.stringify(values);
  // biome-ignore lint/correctness/useExhaustiveDependencies: opens again whenever a setting changes.
  useEffect(() => {
    const timer = setTimeout(() => bloom.current?.bloom(), 250);
    return () => clearTimeout(timer);
  }, [settings]);
  return (
    <Card>
      <span className="font-semibold text-foreground">Your first theme is ready</span>
      <span className="text-muted-foreground text-sm">Monsoon Teal · 14 tokens changed</span>
      {/* The rangoli wraps the button alone and draws behind it, in room kept clear of the words. */}
      <div
        className={`flex w-full items-center justify-center ${bloomRoom[String(values.size ?? "md")] ?? "h-48"}`}
      >
        <RangoliBloom {...props<ComponentProps<typeof RangoliBloom>>(values)} ref={bloom}>
          <Button
            onClick={(event) => {
              bloom.current?.bloom(event);
              setSaid("Theme published");
            }}
          >
            Publish theme
          </Button>
        </RangoliBloom>
      </div>
      <span className="min-h-5 text-muted-foreground text-sm" aria-live="polite">
        {said}
      </span>
    </Card>
  );
}

/** Invites sent: petals burst from the button, once as the settings change and on each press. */
function Burst({ values }: { values: ControlValues }) {
  const petals = useRef<PetalBurstHandle>(null);
  const [said, setSaid] = useState("");
  const settings = JSON.stringify(values);
  // biome-ignore lint/correctness/useExhaustiveDependencies: bursts again whenever a setting changes.
  useEffect(() => {
    const button = petals.current?.querySelector("button");
    const timer = setTimeout(() => petals.current?.burst(button ?? undefined), 250);
    return () => clearTimeout(timer);
  }, [settings]);
  return (
    <PetalBurst {...props<ComponentProps<typeof PetalBurst>>(values)} ref={petals}>
      <Card>
        <span className="font-semibold text-foreground">Invite your team</span>
        <span className="text-muted-foreground text-sm">Asha, Ravi and 3 others</span>
        <Button
          className="mt-2"
          onClick={(event) => {
            petals.current?.burst(event);
            setSaid("Invites sent");
          }}
        >
          Send invites
        </Button>
        <span className="min-h-5 text-muted-foreground text-sm" aria-live="polite">
          {said}
        </span>
      </Card>
    </PetalBurst>
  );
}

function Hold({ values }: { values: ControlValues }) {
  const [archived, setArchived] = useState(0);
  return (
    <Card>
      <span className="font-semibold text-foreground">Autumn menu</span>
      <span className="text-muted-foreground text-sm">Saffron Cafe · 42 dishes</span>
      <HoldToConfirm
        {...props<ComponentProps<typeof HoldToConfirm>>(values)}
        className="mt-2"
        onConfirm={() => setArchived((count) => count + 1)}
      />
      <span className="min-h-5 text-muted-foreground text-sm" aria-live="polite">
        {archived > 0 ? `Menu archived${archived > 1 ? ` (${archived})` : ""}` : ""}
      </span>
    </Card>
  );
}

const threads = [
  { id: "menu", from: "Saffron Cafe", subject: "Autumn menu proofs" },
  { id: "pay", from: "Peacock Pay", subject: "Your payout is on its way" },
  { id: "studio", from: "Lotus Studio", subject: "Logo sketches, round two" },
];

function Rows({ values }: { values: ControlValues }) {
  const [said, setSaid] = useState("");
  return (
    <div className="flex w-80 max-w-full flex-col gap-2">
      <ul className="m-0 flex list-none flex-col divide-y divide-border overflow-hidden rounded-card border border-border bg-surface p-0">
        {threads.map((thread) => (
          <li key={thread.id}>
            <SwipeActions
              {...props<Omit<ComponentProps<typeof SwipeActions>, "actions">>(values)}
              moreLabel={`${String(values.moreLabel ?? "More actions")} for ${thread.from}`}
              actions={[
                { label: "Archive", onSelect: () => setSaid(`Archived ${thread.from}`) },
                {
                  label: "Delete",
                  destructive: true,
                  onSelect: () => setSaid(`Deleted ${thread.from}`),
                },
              ]}
            >
              <div className="flex flex-col px-4 py-3 text-start">
                <span className="font-medium text-foreground text-sm">{thread.from}</span>
                <span className="truncate text-muted-foreground text-sm">{thread.subject}</span>
              </div>
            </SwipeActions>
          </li>
        ))}
      </ul>
      <span className="min-h-5 text-muted-foreground text-sm" aria-live="polite">
        {said}
      </span>
    </div>
  );
}

export const feedbackSamples: Readonly<Record<string, Sample>> = {
  "rangoli-bloom": (values) => <Bloom values={values} />,
  "petal-burst": (values) => <Burst values={values} />,
  "hold-to-confirm": (values) => <Hold values={values} />,
  "swipe-actions": (values) => <Rows values={values} />,
};
