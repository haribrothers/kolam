"use client";

import { useState } from "react";
import { Button } from "../button";
import { Stepper, type StepperProps } from ".";

const setup = [{ label: "Account" }, { label: "Team" }, { label: "Theme" }];

export function StepperDemo(preview: Partial<StepperProps>) {
  const [current, setCurrent] = useState(1);
  const [reached, setReached] = useState(1);
  return (
    <div className="flex max-w-2xl flex-col gap-8">
      <section className="flex flex-col gap-4">
        <Stepper
          aria-label="Workspace setup"
          steps={setup.map((step, index) => ({
            ...step,
            status: index === current ? "current" : index <= reached ? "complete" : "upcoming",
          }))}
          clickable
          onStepClick={setCurrent}
          {...preview}
        />
        <p className="text-muted-foreground text-sm">
          Step {current + 1} of {setup.length}: {setup[current]?.label}
        </p>
        <div className="flex gap-2">
          <Button
            variant="outline"
            disabled={current === 0}
            onClick={() => setCurrent((n) => Math.max(0, n - 1))}
          >
            Back
          </Button>
          <Button
            disabled={current === setup.length - 1}
            onClick={() => {
              const next = Math.min(setup.length - 1, current + 1);
              setCurrent(next);
              setReached((n) => Math.max(n, next));
            }}
          >
            Next
          </Button>
        </div>
      </section>
      <Stepper
        aria-label="Checkout"
        orientation="vertical"
        steps={[
          { label: "Details", status: "complete" },
          { label: "Payment", status: "error", description: "Card was declined" },
          { label: "Review", status: "upcoming" },
        ]}
      />
    </div>
  );
}
