"use client";

import { useState } from "react";
import { Button } from "../button";
import { Checkbox, type CheckboxProps } from ".";

const topics = ["Invoices", "Receipts", "Reminders"] as const;

export function CheckboxDemo(preview: Partial<CheckboxProps>) {
  const [ticked, setTicked] = useState<Record<string, boolean>>({
    Invoices: true,
    Receipts: false,
    Reminders: false,
  });
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const values = Object.values(ticked);
  const all = values.every(Boolean);
  const some = values.some(Boolean);
  return (
    <div className="flex max-w-sm flex-col gap-6">
      <div className="flex flex-col gap-3">
        <Checkbox
          label="Select all"
          checked={all ? true : some ? "indeterminate" : false}
          onCheckedChange={(next) =>
            setTicked(Object.fromEntries(topics.map((topic) => [topic, next])))
          }
          {...preview}
        />
        <div className="flex flex-col gap-3 ps-7">
          {topics.map((topic) => (
            <Checkbox
              key={topic}
              label={topic}
              checked={ticked[topic]}
              onCheckedChange={(next) => setTicked((t) => ({ ...t, [topic]: next }))}
            />
          ))}
        </div>
      </div>
      <Checkbox label="Weekly digest" description="One email on Mondays" defaultChecked />
      <Checkbox label="Required by admin" disabled defaultChecked />
      <Checkbox variant="card" label="Share usage data" description="Helps us fix bugs sooner" />
      <form
        aria-label="Licence"
        noValidate
        className="flex flex-col items-start gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          setError(accepted ? undefined : "Accept to continue");
        }}
      >
        <div>
          <Checkbox
            label="I accept the licence"
            checked={accepted}
            error={error}
            onCheckedChange={(next) => {
              setAccepted(next);
              if (next) setError(undefined);
            }}
          />
        </div>
        <Button type="submit" size="sm">
          Continue
        </Button>
      </form>
    </div>
  );
}
