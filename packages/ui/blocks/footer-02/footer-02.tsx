"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import { Button } from "../../src/button";
import { Field } from "../../src/field";
import { InputGroup } from "../../src/input-group";
import { Separator } from "../../src/separator";
import { type FooterColumn, type FooterLink, lumen } from "./sample-data";

export interface Footer02Props {
  /** The product's name, beside its mark. Without it the footer shows its sample content. */
  brand?: string;
  /** A line over the newsletter field. */
  tagline?: string;
  /** Columns of links. */
  columns?: FooterColumn[];
  /** The line at the start of the bottom row. */
  copyright?: string;
  /** How the service is doing, such as "All systems normal", after a green dot. Hidden when absent. */
  status?: string;
  /** The links at the end of the bottom row. */
  links?: FooterLink[];
  /**
   * Called with a valid address. The thank-you message shows once it is done, after the promise
   * when it returns one.
   */
  onSubscribe?: (email: string) => void | Promise<void>;
  className?: string;
}

const linkStyles =
  "rounded-badge text-muted-foreground no-underline outline-none transition-colors duration-(--duration-fast) ease-standard hover:text-foreground focus-visible:shadow-focus-ring pointer-coarse:inline-flex pointer-coarse:min-h-touch-min pointer-coarse:min-w-touch-min pointer-coarse:items-center";

/**
 * A page footer: a newsletter form, columns of links and a bottom row. Under 768 px the columns
 * form a 2 × 2 grid under the newsletter. On its own it shows sample content; give it a `brand`
 * and it shows only what you pass.
 */
export function Footer02({ className, onSubscribe, ...props }: Footer02Props) {
  const { brand, tagline, columns, copyright, status, links } =
    props.brand === undefined ? { ...lumen, ...props, brand: lumen.brand } : props;
  return (
    <footer
      data-slot="footer-02"
      className={`bg-background px-4 pt-12 pb-8 text-foreground text-sm sm:px-6 ${className ?? ""}`}
    >
      <div className="mx-auto max-w-page">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,21.5rem)_minmax(0,1fr)] lg:gap-8">
          <div className="max-w-sm">
            <p className="flex items-center gap-2 font-semibold text-base">
              <span aria-hidden="true" className="size-5.5 rounded-badge bg-primary" />
              {brand}
            </p>
            {tagline ? <p className="mt-3 text-muted-foreground">{tagline}</p> : null}
            <Newsletter onSubscribe={onSubscribe} />
          </div>
          {columns?.length ? (
            <nav aria-label="Footer">
              <ul className="grid grid-cols-2 gap-x-6 gap-y-8 md:auto-cols-fr md:grid-flow-col md:grid-cols-none">
                {columns.map((column) => (
                  <li key={column.title}>
                    <h2 className="font-semibold">{column.title}</h2>
                    <ul className="mt-2 flex flex-col gap-2 pointer-coarse:gap-0">
                      {column.links.map((link) => (
                        <li key={link.label}>
                          <a href={link.href} className={linkStyles}>
                            {link.label}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ul>
            </nav>
          ) : null}
        </div>
        <Separator className="mt-12" />
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-5 text-muted-foreground text-xs">
          {copyright ? <p className="me-auto max-sm:w-full">{copyright}</p> : null}
          {status ? (
            <p className="flex items-center gap-1.5">
              <span
                aria-hidden="true"
                data-slot="footer-02-status-dot"
                className="size-2 rounded-full bg-success"
              />
              {status}
            </p>
          ) : null}
          {links?.map((link) => (
            <a key={link.label} href={link.href} className={linkStyles}>
              {link.label}
            </a>
          ))}
        </div>
      </div>
    </footer>
  );
}

const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

/** One email field. A valid address calls `onSubscribe`, then the form makes way for the thanks. */
function Newsletter({ onSubscribe }: Pick<Footer02Props, "onSubscribe">) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const thanks = useRef<HTMLParagraphElement>(null);

  // The form that held the focus is gone, so the message takes it and is read out.
  useEffect(() => {
    if (done) thanks.current?.focus();
  }, [done]);

  const subscribe = async (event: FormEvent) => {
    event.preventDefault();
    if (pending) return;
    const address = email.trim();
    if (!isEmail(address)) {
      setError("Enter an email address like name@company.com.");
      form.current?.querySelector("input")?.focus();
      return;
    }
    const result = onSubscribe?.(address);
    if (result) {
      setPending(true);
      try {
        await result;
      } finally {
        setPending(false);
      }
    }
    setDone(true);
  };

  if (done) {
    return (
      <p ref={thanks} tabIndex={-1} className="mt-4 rounded-badge text-success-text outline-none">
        Thanks. Check your inbox to confirm.
      </p>
    );
  }
  return (
    <form ref={form} noValidate onSubmit={subscribe} className="mt-3 flex items-start gap-2">
      <Field label="Email" error={error} className="min-w-0 flex-1 **:data-[slot=label]:sr-only">
        <InputGroup
          type="email"
          name="email"
          autoComplete="email"
          placeholder="you@company.com"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            setError(undefined);
          }}
        />
      </Field>

      <Button type="submit" loading={pending} aria-disabled={pending || undefined}>
        Subscribe
      </Button>
    </form>
  );
}
