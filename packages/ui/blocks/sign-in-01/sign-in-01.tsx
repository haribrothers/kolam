"use client";

import { type FormEvent, useRef, useState } from "react";
import { Alert } from "../../src/alert";
import { Button } from "../../src/button";
import { Field } from "../../src/field";
import { Input } from "../../src/input";
import { InputGroup } from "../../src/input-group";
import { Separator } from "../../src/separator";
import { GitHubMark, GoogleMark } from "./provider-marks";
import { lumen, type Quote } from "./sample-data";

export type SignInProvider = "google" | "github";

export interface SignIn01Props {
  /** The product's name, on the brand panel and in the last line. */
  brand?: string;
  /** A customer's words at the foot of the brand panel. */
  quote?: Quote;
  /** The social buttons, in order. An empty list leaves them and the "or" line out. */
  providers?: SignInProvider[];
  /** Called with the provider whose button was clicked. */
  onProvider?: (provider: SignInProvider) => void;
  /** Called with both fields filled. The button waits for the promise when it returns one. */
  onSubmit?: (values: { email: string; password: string }) => void | Promise<void>;
  /**
   * Why signing in failed, in an alert above the fields. Say the same for an unknown email and a
   * wrong password, so it never tells who has an account.
   */
  error?: string;
  /** Where "Forgot password?" leads. */
  forgotHref?: string;
  /** Where "Create an account" leads. */
  signUpHref?: string;
  className?: string;
}

const providerButtons = {
  google: { name: "Google", Mark: GoogleMark },
  github: { name: "GitHub", Mark: GitHubMark },
} as const;

const linkStyles =
  "rounded-badge outline-none focus-visible:shadow-focus-ring pointer-coarse:min-h-touch-min";

/**
 * A sign-in page: social buttons, an email and a password, beside a dark brand panel from 1024 px.
 * Give it `min-h-dvh` to fill the window. It is only the form: `onSubmit` does the signing in.
 */
export function SignIn01({
  brand = lumen.brand,
  quote = lumen.quote,
  providers = ["google", "github"],
  onProvider,
  onSubmit,
  error,
  forgotHref = "#forgot-password",
  signUpHref = "#sign-up",
  className,
}: SignIn01Props) {
  const form = useRef<HTMLFormElement>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [shown, setShown] = useState(false);
  const [missing, setMissing] = useState<{ email?: string; password?: string }>({});
  const [pending, setPending] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (pending) return;
    const address = email.trim();
    const next = {
      ...(address ? {} : { email: "Enter your work email." }),
      ...(password ? {} : { password: "Enter your password." }),
    };
    setMissing(next);
    const first = Object.keys(next)[0];
    if (first) {
      form.current?.querySelector<HTMLInputElement>(`input[name=${first}]`)?.focus();
      return;
    }
    setPending(true);
    try {
      await onSubmit?.({ email: address, password });
    } finally {
      setPending(false);
    }
  };

  return (
    <div
      data-slot="sign-in-01"
      className={`grid bg-background text-foreground lg:min-h-160 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] ${className ?? ""}`}
    >
      <BrandPanel brand={brand} quote={quote} />
      <div className="flex items-center justify-center px-4 py-12 sm:px-6">
        <div className="w-full max-w-90">
          <h1 className="h3">Welcome back</h1>
          {providers.length > 0 ? (
            <>
              <div className="mt-5 flex flex-wrap gap-2">
                {providers.map((provider) => {
                  const { name, Mark } = providerButtons[provider];
                  return (
                    <Button
                      key={provider}
                      variant="outline"
                      className="min-w-0 flex-1"
                      startIcon={<Mark />}
                      onClick={() => onProvider?.(provider)}
                    >
                      {name}
                    </Button>
                  );
                })}
              </div>
              <Separator label="or" className="mt-5" />
            </>
          ) : null}
          <form
            ref={form}
            noValidate
            onSubmit={submit}
            className="mt-5 flex flex-col gap-4 pointer-coarse:gap-5"
          >
            {error ? (
              <Alert variant="danger" urgent>
                {error}
              </Alert>
            ) : null}
            <Field label="Work email" error={missing.email}>
              <Input
                type="email"
                name="email"
                autoComplete="username"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setMissing(({ email: _, ...rest }) => rest);
                }}
              />
            </Field>
            <div className="relative">
              <Field label="Password" error={missing.password}>
                <InputGroup
                  type={shown ? "text" : "password"}
                  name="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    setMissing(({ password: _, ...rest }) => rest);
                  }}
                  end={
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-pressed={shown}
                      className="text-muted-foreground"
                      onClick={() => setShown((now) => !now)}
                    >
                      {shown ? "Hide " : "Show "}
                      <span className="sr-only">password</span>
                    </Button>
                  }
                />
              </Field>
              {/* Beside the label, and after the field, so Tab goes from the email to the password. */}
              <a
                href={forgotHref}
                className={`absolute end-0 top-0 flex items-center text-accent-text text-xs leading-5 no-underline hover:underline pointer-coarse:-top-4.5 pointer-coarse:items-end pointer-coarse:pb-1.5 ${linkStyles}`}
              >
                Forgot password?
              </a>
            </div>
            <Button type="submit" loading={pending} aria-disabled={pending || undefined}>
              Sign in
            </Button>
          </form>
          <p className="mt-5 text-center text-muted-foreground text-sm">
            New to {brand}?{" "}
            <a
              href={signUpHref}
              className={`font-medium text-foreground underline underline-offset-4 hover:no-underline ${linkStyles}`}
            >
              Create an account
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}

/** The product's name, a kolam drawn on its dots and a customer's words, dark in every mode. */
function BrandPanel({ brand, quote }: { brand: string; quote: Quote }) {
  return (
    <div
      data-mode="dark"
      data-slot="sign-in-01-brand"
      className="relative isolate flex flex-col justify-between gap-8 overflow-hidden bg-surface p-10 text-foreground max-lg:hidden"
    >
      <div
        aria-hidden="true"
        data-slot="sign-in-01-kolam"
        // The gap between dots; the line is sized from it, so it runs between them.
        className="pointer-events-none absolute inset-0 -z-10 [--pulli:1.5rem]"
      >
        <div className="absolute inset-0 bg-[radial-gradient(circle,var(--input)_1px,transparent_1.5px)] bg-center bg-size-[var(--pulli)_var(--pulli)]" />
        <svg
          viewBox="0 0 32 32"
          aria-hidden="true"
          focusable={false}
          className="absolute top-1/2 left-1/2 size-[calc(var(--pulli)*11)] -translate-1/2"
        >
          <path
            d="M16 3Q29 3 29 16Q29 29 16 29Q3 29 3 16Q3 3 16 3Q16 16 29 16Q16 16 16 29Q16 16 3 16Q16 16 16 3"
            strokeWidth="0.17"
            className="fill-none stroke-accent/70"
          />
        </svg>
      </div>
      <p className="flex items-center gap-2 font-semibold text-base">
        <span aria-hidden="true" className="size-5.5 rounded-badge bg-primary" />
        {brand}
      </p>
      <figure className="max-w-sm">
        <blockquote className="text-pretty text-base leading-relaxed">“{quote.text}”</blockquote>
        <figcaption className="mt-1 text-muted-foreground text-sm">{quote.by}</figcaption>
      </figure>
    </div>
  );
}
