"use client";

import { Onboarding02 } from "@internal/ui/blocks/onboarding-02";
import { lumen } from "@internal/ui/blocks/onboarding-02/sample-data";
import { CommandGroup, CommandItem, CommandPalette } from "@internal/ui/components/command-palette";
import { Icon } from "@internal/ui/components/icon";
import { useState } from "react";

/** The sample's steps tick themselves off, and "Try it" opens the command palette. */
export function OnboardingDemo() {
  const [done, setDone] = useState(() => lumen.steps.map((step) => step.done));
  const [open, setOpen] = useState(false);
  const finish = (index: number) =>
    setDone((now) => now.map((was, place) => was || place === index));
  return (
    <>
      <Onboarding02
        title={lumen.title}
        tip={lumen.tip}
        steps={lumen.steps.map((step, index) => ({
          ...step,
          done: done[index] ?? false,
          onAction: () => finish(index),
        }))}
        onTry={() => setOpen(true)}
      />
      <CommandPalette open={open} onOpenChange={setOpen}>
        <CommandGroup heading="Dashboards">
          <CommandItem icon={<Icon name="chart-bar" />} onSelect={() => setOpen(false)}>
            Weekly revenue
          </CommandItem>
          <CommandItem icon={<Icon name="chart-bar" />} onSelect={() => setOpen(false)}>
            New customers
          </CommandItem>
        </CommandGroup>
        <CommandGroup heading="Teammates">
          <CommandItem icon={<Icon name="user" />} onSelect={() => setOpen(false)}>
            Ana Ribeiro
          </CommandItem>
        </CommandGroup>
      </CommandPalette>
    </>
  );
}
