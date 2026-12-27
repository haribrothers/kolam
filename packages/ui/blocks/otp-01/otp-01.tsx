"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import { Button } from "../../src/button";
import { Icon } from "../../src/icon";
import { InputOtp } from "../../src/input-otp";

export interface Otp01Props {
  /** The address the code went to. */
  email?: string;
  /** Seconds until the code can be sent again for the first time. After that it is a minute. */
  resendIn?: number;
  /** Called with the six digits. The button waits for the promise when it returns one. */
  onVerify?: (code: string) => void | Promise<void>;
  /** Called by "Resend code". */
  onResend?: () => void;
  /** Why the code failed, under the cells, such as "That code didn’t work. Check the email and try again." */
  error?: string;
  className?: string;
}

const length = 6;
const waitAfterResend = 60;

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

/**
 * The seconds left until `restart` is called again. It counts against the clock, so a tab in the
 * background, whose timers run late, still shows the right time.
 */
function useCountdown(seconds: number): [left: number, restart: (seconds: number) => void] {
  const [left, setLeft] = useState(seconds);
  const [run, setRun] = useState({ seconds });
  useEffect(() => {
    const end = Date.now() + run.seconds * 1000;
    setLeft(run.seconds);
    const timer = setInterval(() => {
      const now = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setLeft(now);
      if (now === 0) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [run]);
  return [left, (next) => setRun({ seconds: next })];
}

/**
 * A form for the six-digit code in an email: pasting the code fills every cell, and a new one can
 * be asked for once the timer ends. It is only the form: `onVerify` checks the code.
 */
export function Otp01({
  email = "rohan@saffronhealth.example",
  resendIn = 42,
  onVerify,
  onResend,
  error,
  className,
}: Otp01Props) {
  const [code, setCode] = useState("");
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(0);
  const [left, restart] = useCountdown(resendIn);
  const form = useRef<HTMLFormElement>(null);
  const verify = useRef<HTMLButtonElement>(null);
  const pasted = useRef(false);
  const complete = code.length === length;

  // After a paste there is nothing left to type, so the focus goes on to the button, once the full
  // code has turned it on. Typing the last digit leaves it in place, to correct that digit.
  useEffect(() => {
    if (!complete || !pasted.current) return;
    pasted.current = false;
    const frame = requestAnimationFrame(() => verify.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [complete]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (pending || !complete) return;
    setPending(true);
    try {
      await onVerify?.(code);
    } finally {
      setPending(false);
    }
  };

  const resend = () => {
    onResend?.();
    restart(waitAfterResend);
    setSent((times) => times + 1);
    // The button gives way to the timer, so the focus goes to where the new code goes.
    form.current?.querySelector<HTMLInputElement>("[data-slot=input-otp-slot]")?.focus();
  };

  return (
    <div
      data-slot="otp-01"
      className={`flex items-center justify-center bg-background px-4 py-12 text-center text-foreground sm:px-6 ${className ?? ""}`}
    >
      <div className="flex w-full max-w-95 flex-col items-center">
        <span className="flex size-11 items-center justify-center rounded-card border border-border bg-surface text-accent-text">
          <Icon name="mail" size="lg" />
        </span>
        <h1 className="h3 mt-4">Check your email</h1>
        <p className="mt-1 text-pretty text-muted-foreground text-sm">
          We sent a 6-digit code to{" "}
          <strong className="break-words font-medium text-foreground">{email}</strong>
        </p>
        <form
          ref={form}
          noValidate
          onSubmit={submit}
          onPasteCapture={() => {
            pasted.current = true;
          }}
          className="mt-5 flex w-full flex-col gap-4"
        >
          <InputOtp
            length={length}
            size="lg"
            name="code"
            aria-label="6-digit code"
            value={code}
            onValueChange={(next) => {
              if (next.length < length) pasted.current = false;
              setCode(next);
            }}
            error={error}
            className="items-center"
          />
          <Button
            ref={verify}
            type="submit"
            disabled={!complete}
            loading={pending}
            aria-disabled={pending || undefined}
          >
            Verify
          </Button>
        </form>
        <div className="mt-4 flex min-h-control items-center text-muted-foreground text-sm">
          {left > 0 ? (
            <p>
              Didn’t get it? Resend in <span className="tabular-nums">{clock(left)}</span>
            </p>
          ) : (
            <Button variant="link" onClick={resend}>
              Resend code
            </Button>
          )}
        </div>
        <p role="status" className="sr-only">
          {sent > 0 && left > 0 ? "We sent a new code." : ""}
        </p>
      </div>
    </div>
  );
}
