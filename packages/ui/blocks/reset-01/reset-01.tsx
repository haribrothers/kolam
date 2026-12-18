"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import { Alert } from "../../src/alert";
import { Button } from "../../src/button";
import { Field } from "../../src/field";
import { Icon } from "../../src/icon";
import { Input } from "../../src/input";

export interface Reset01Props {
  /** Where "Back to sign in" leads. */
  signInHref?: string;
  /** How long the link in the email works, in minutes. */
  linkMinutes?: number;
  /**
   * Called with a valid address. The message after it is the same for every address, whatever this
   * does, so it never tells who has an account. The button waits for the promise when it returns one.
   */
  onSubmit?: (email: string) => void | Promise<void>;
  className?: string;
}

/** How long "Resend link" waits before it can be used again, in ms. */
const resendWait = 30_000;

const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

/**
 * A form that asks for a link to reset a password, and says the same for every address. It is only
 * the form: `onSubmit` sends the email.
 */
export function Reset01({
  signInHref = "#sign-in",
  linkMinutes = 30,
  onSubmit,
  className,
}: Reset01Props) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);
  /** How often a link was asked for. */
  const [sent, setSent] = useState(0);
  const [waiting, setWaiting] = useState(false);
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (sent === 0) return;
    setWaiting(true);
    const timer = setTimeout(() => setWaiting(false), resendWait);
    return () => clearTimeout(timer);
  }, [sent]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (pending || waiting) return;
    const address = email.trim();
    if (!isEmail(address)) {
      setError(
        address ? "Enter an email address like name@company.com." : "Enter your work email.",
      );
      form.current?.querySelector("input")?.focus();
      return;
    }
    setPending(true);
    try {
      await onSubmit?.(address);
    } finally {
      setPending(false);
      setWaiting(true);
      setSent((times) => times + 1);
    }
  };

  return (
    <div
      data-slot="reset-01"
      className={`flex items-center justify-center bg-background px-4 py-12 text-foreground sm:px-6 ${className ?? ""}`}
    >
      <div className="w-full max-w-90">
        <Button
          variant="link"
          startIcon={<Icon name="chevron-left" />}
          className="text-muted-foreground! no-underline! hover:text-foreground!"
          render={<a href={signInHref} />}
        >
          Back to sign in
        </Button>
        <h1 className="h3 mt-3">Reset your password</h1>
        <p className="mt-1 text-pretty text-muted-foreground text-sm">
          Enter your work email and we’ll send a reset link.
        </p>
        <form ref={form} noValidate onSubmit={submit} className="mt-5 flex flex-col gap-3">
          <Field label="Work email" error={error}>
            <Input
              type="email"
              name="email"
              autoComplete="username"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setError(undefined);
              }}
            />
          </Field>
          {/* It keeps the focus while it waits, so it is marked disabled instead of switched off. */}
          <Button type="submit" loading={pending} aria-disabled={pending || waiting || undefined}>
            {sent > 0 ? "Resend link" : "Send reset link"}
          </Button>
          <div role="status">
            {sent > 0 ? (
              <Alert variant="success">
                If an account exists for that email, a link is on its way. It works for{" "}
                {linkMinutes} {linkMinutes === 1 ? "minute" : "minutes"}.
              </Alert>
            ) : null}
          </div>
        </form>
      </div>
    </div>
  );
}
