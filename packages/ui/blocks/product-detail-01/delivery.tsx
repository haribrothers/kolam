"use client";

import { type FormEvent, useId, useRef, useState } from "react";
import { Button } from "../../src/button";
import { Field } from "../../src/field";
import { Icon } from "../../src/icon";
import { Input } from "../../src/input";
import { Popover, PopoverContent, PopoverTrigger } from "../../src/popover";

/** When it arrives and where, with the PIN code to change. The PIN stays on the page. */
export function Delivery({
  arrival,
  defaultPin,
  onPinChange,
}: {
  arrival: string;
  defaultPin: string;
  onPinChange: ((pin: string) => void) | undefined;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [pin, setPin] = useState(defaultPin);
  const [draft, setDraft] = useState("");
  const error = /^\d{6}$/.test(draft.trim()) ? undefined : "Enter a 6-digit PIN code.";

  const save = (event: FormEvent) => {
    event.preventDefault();
    // The popover's form is drawn elsewhere but still inside the page's own, for React.
    event.stopPropagation();
    if (error) {
      input.current?.focus();
      return;
    }
    const next = draft.trim();
    setPin(next);
    setOpen(false);
    if (next !== pin) onPinChange?.(next);
  };

  return (
    <div className="flex min-h-14 items-center gap-3 rounded-card border border-border bg-surface px-4 py-2 text-sm">
      <Icon name="map-pin" size="lg" className="shrink-0 text-muted-foreground" />
      <p role="status" className="min-w-0 flex-1 text-pretty">
        <bdi>
          Delivers by <strong className="font-semibold">{arrival}</strong> to{" "}
          <span className="tabular-nums">{pin}</span>
        </bdi>
      </p>
      <Popover
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (next) setDraft(pin);
        }}
        align="end"
      >
        <PopoverTrigger variant="link" aria-label="Change PIN code">
          Change
        </PopoverTrigger>
        <PopoverContent aria-labelledby={`${id}-title`} className="w-72">
          <form noValidate onSubmit={save} className="flex flex-col gap-3">
            <p id={`${id}-title`} className="font-medium">
              Where should it go?
            </p>
            <Field label="PIN code" error={error}>
              <Input
                ref={input}
                name="pin"
                autoComplete="postal-code"
                inputMode="numeric"
                className="tabular-nums"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
              />
            </Field>
            <Button type="submit">Check delivery</Button>
          </form>
        </PopoverContent>
      </Popover>
    </div>
  );
}
