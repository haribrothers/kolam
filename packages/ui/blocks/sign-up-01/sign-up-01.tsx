"use client";

import { type FormEvent, useRef, useState } from "react";
import { Button } from "../../src/button";
import { Checkbox } from "../../src/checkbox";
import { Field } from "../../src/field";
import { Input } from "../../src/input";
import { Progress } from "../../src/progress";
import { passwordRules, rulesMet, strengthLabel } from "./password-strength";

export interface SignUp01Props {
  /** The heading, and the page's h1. */
  title?: string;
  /** A line under the heading, such as what the trial includes. */
  subtitle?: string;
  /** Where "Terms" leads. */
  termsHref?: string;
  /** Where "Privacy Policy" leads. */
  privacyHref?: string;
  /**
   * How many of the four rules a password has to meet before the form submits, from 0 to 4. The
   * meter only rates it: a password that meets this many is taken, whatever its label.
   */
  minStrength?: number;
  /** Called with every field filled. The button waits for the promise when it returns one. */
  onSubmit?: (values: { name: string; email: string; password: string }) => void | Promise<void>;
  className?: string;
}

type Errors = Partial<Record<"name" | "email" | "password" | "terms", string>>;

const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

const linkStyles =
  "rounded-badge text-foreground underline underline-offset-4 outline-none hover:no-underline focus-visible:shadow-focus-ring";

/**
 * A sign-up form that rates the password while it is typed: four bars, one per rule, and a word
 * for how strong it is. It is only the form: `onSubmit` makes the account.
 */
export function SignUp01({
  title = "Create your account",
  subtitle = "14-day Pro trial. No card needed.",
  termsHref = "#terms",
  privacyHref = "#privacy",
  minStrength = 2,
  onSubmit,
  className,
}: SignUp01Props) {
  const form = useRef<HTMLFormElement>(null);
  const [values, setValues] = useState({ name: "", email: "", password: "" });
  const [agreed, setAgreed] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [pending, setPending] = useState(false);

  const change = (name: keyof typeof values, value: string) => {
    setValues((now) => ({ ...now, [name]: value }));
    setErrors((now) => ({ ...now, [name]: undefined }));
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (pending) return;
    const name = values.name.trim();
    const email = values.email.trim();
    const { password } = values;
    const found: Errors = {};
    if (!name) found.name = "Enter your full name.";
    if (!email) found.email = "Enter your work email.";
    else if (!isEmail(email)) found.email = "Enter an email address like name@company.com.";
    if (!password) found.password = "Enter a password.";
    else if (rulesMet(password).length < minStrength) found.password = strongerHint(password);
    if (!agreed) found.terms = "Agree to the Terms and Privacy Policy to continue.";
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) {
      const control = first === "terms" ? "[role=checkbox]" : `input[name=${first}]`;
      form.current?.querySelector<HTMLElement>(control)?.focus();
      return;
    }
    setPending(true);
    try {
      await onSubmit?.({ name, email, password });
    } finally {
      setPending(false);
    }
  };

  return (
    <div
      data-slot="sign-up-01"
      className={`flex items-center justify-center bg-background px-4 py-12 text-foreground sm:px-6 ${className ?? ""}`}
    >
      <div className="w-full max-w-90">
        <h1 className="h3">{title}</h1>
        {subtitle ? <p className="mt-1 text-muted-foreground text-sm">{subtitle}</p> : null}
        <form ref={form} noValidate onSubmit={submit} className="mt-6 flex flex-col gap-4">
          <Field label="Full name" error={errors.name}>
            <Input
              name="name"
              autoComplete="name"
              value={values.name}
              onChange={(event) => change("name", event.target.value)}
            />
          </Field>
          <Field label="Work email" error={errors.email}>
            <Input
              type="email"
              name="email"
              autoComplete="email"
              value={values.email}
              onChange={(event) => change("email", event.target.value)}
            />
          </Field>
          <div>
            <Field label="Password" error={errors.password}>
              <Input
                type="password"
                name="password"
                autoComplete="new-password"
                value={values.password}
                onChange={(event) => change("password", event.target.value)}
              />
            </Field>
            <StrengthMeter password={values.password} />
          </div>
          <div>
            <Checkbox
              checked={agreed}
              onCheckedChange={(next) => {
                setAgreed(next);
                setErrors((now) => ({ ...now, terms: undefined }));
              }}
              error={errors.terms}
              label={
                <>
                  I agree to the{" "}
                  <a href={termsHref} className={linkStyles}>
                    Terms
                  </a>{" "}
                  and{" "}
                  <a href={privacyHref} className={linkStyles}>
                    Privacy Policy
                  </a>
                </>
              }
            />
          </div>
          <Button type="submit" loading={pending} aria-disabled={pending || undefined}>
            Create account
          </Button>
        </form>
      </div>
    </div>
  );
}

/** One bar per rule, full once it is met, and the strength in words, announced as it changes. */
function StrengthMeter({ password }: { password: string }) {
  const met = rulesMet(password).length;
  return (
    <div data-slot="sign-up-01-strength" className="mt-2">
      {/* The words below say what the bars show. */}
      <div aria-hidden="true" className="flex gap-1">
        {passwordRules.map((rule, index) => (
          <Progress key={rule.id} size="sm" value={index < met ? 100 : 0} className="flex-1" />
        ))}
      </div>
      <p
        role="status"
        className={`mt-1.5 min-h-4 text-xs leading-4 ${met === passwordRules.length ? "text-success-text" : "text-muted-foreground"}`}
      >
        {strengthLabel(met)}
      </p>
    </div>
  );
}

/** "Make it stronger: add a number or a symbol." from the rules the password doesn't meet. */
function strongerHint(password: string): string {
  const met = rulesMet(password);
  const missing = passwordRules.filter((rule) => !met.includes(rule.id)).map((rule) => rule.add);
  const last = missing.pop();
  return `Make it stronger: add ${missing.length > 0 ? `${missing.join(", ")} or ` : ""}${last}.`;
}
