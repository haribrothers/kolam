"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import { Button } from "../../../src/button";
import { Card } from "../../../src/card";
import { Field } from "../../../src/field";
import { Input } from "../../../src/input";
import { newsletter } from "./site";

const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

/** The id of the card with the email field, which every page has once. */
const cardId = "subscribe";

/** The header's button. It takes the reader to the email field. */
export function SubscribeButton() {
  const goToField = () => {
    const card = document.getElementById(cardId);
    // Once they have subscribed the thank-you stands in the field's place.
    const target = card?.querySelector<HTMLElement>("input, [role=status]");
    // The browser scrolls to what takes the focus, as far as it has to.
    target?.focus();
  };
  return (
    <Button variant="outline" onClick={goToField}>
      Subscribe
    </Button>
  );
}

/** One email field. A valid address calls `onSubscribe`, then the thanks take the form's place. */
export function SubscribeCard({
  onSubscribe,
}: {
  /** Gets a valid address. When it returns a promise, the thanks wait for it. */
  onSubscribe: (email: string) => void | Promise<void>;
}) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string>();
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const form = useRef<HTMLFormElement>(null);
  const thanks = useRef<HTMLParagraphElement>(null);

  // The form that held the focus is gone, so the message takes it and is read out.
  useEffect(() => {
    if (state === "done") thanks.current?.focus();
  }, [state]);

  const fail = (message: string) => {
    setError(message);
    form.current?.querySelector("input")?.focus();
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (state === "sending") return;
    const address = email.trim();
    if (!isEmail(address)) {
      fail("Enter an email address like name@company.com.");
      return;
    }
    setState("sending");
    try {
      await onSubscribe(address);
      setState("done");
    } catch {
      setState("idle");
      fail("That didn’t go through. Try again.");
    }
  };

  return (
    <Card id={cardId} padding="md" className="scroll-my-6">
      <div>
        <h2 className="font-semibold text-base">{newsletter.title}</h2>
        {state === "done" ? null : (
          <p className="mt-1 text-muted-foreground text-sm">{newsletter.text}</p>
        )}
      </div>
      {state === "done" ? (
        <p
          ref={thanks}
          role="status"
          tabIndex={-1}
          className="rounded-badge text-sm text-success-text outline-none focus-visible:shadow-focus-ring"
        >
          Thanks. Check your inbox to confirm.
        </p>
      ) : (
        <form ref={form} noValidate onSubmit={submit} className="flex flex-col gap-2.5">
          <Field label="Email" error={error} className="**:data-[slot=label]:sr-only">
            <Input
              type="email"
              name="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setError(undefined);
              }}
            />
          </Field>
          <Button
            type="submit"
            loading={state === "sending"}
            aria-disabled={state === "sending" || undefined}
            className="w-full"
          >
            Subscribe
          </Button>
          <p className="text-muted-foreground text-xs">{newsletter.readers}</p>
        </form>
      )}
    </Card>
  );
}
