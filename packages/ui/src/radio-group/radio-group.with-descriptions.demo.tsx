"use client";

import { RadioGroup, RadioGroupItem } from ".";

export function RadioGroupWithDescriptionsDemo() {
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-3">
      <div>
        <p id="radio-group-notify-label" className="font-medium text-sm">
          Notify me about
        </p>
        <p id="radio-group-notify-hint" className="text-muted-foreground text-xs">
          Applies to every project in Acme.
        </p>
      </div>
      <RadioGroup
        aria-labelledby="radio-group-notify-label"
        aria-describedby="radio-group-notify-hint"
        defaultValue="mentions"
      >
        <RadioGroupItem
          value="all"
          label="All activity"
          description="Every comment, edit and publish."
        />
        <RadioGroupItem
          value="mentions"
          label="Mentions and replies"
          description="Only when someone writes to you."
        />
        <RadioGroupItem
          value="none"
          label="Nothing"
          description="You can still see activity in the app."
        />
      </RadioGroup>
    </div>
  );
}
