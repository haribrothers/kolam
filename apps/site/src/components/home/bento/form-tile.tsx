"use client";

import { Button } from "@internal/ui/components/button";
import { Field } from "@internal/ui/components/field";
import { Icon } from "@internal/ui/components/icon";
import { Input } from "@internal/ui/components/input";
import { useEffect, useRef } from "react";
import type { BentoTile } from "../content";
import { type Beat, Pointer, typing, useLoop } from "../motion";
import { Tile } from "./tile";

interface FormState {
  focused: boolean;
  email: string;
  status: "none" | "error" | "valid";
  sending: boolean;
  done: boolean;
}

/**
 * The form's task: the email field is pressed and the label floats up as the person types; an
 * address without its ending shows the error on that field, the ending clears it, and the button
 * confirms "Account created".
 */
export const formScript = {
  initial: { focused: false, email: "", status: "none", sending: false, done: false },
  finished: { focused: false, email: "asha@acme.co", status: "valid", sending: false, done: true },
  length: 12_000,
  beats: [
    { at: 0, point: "rest" },
    { at: 600, point: "email" },
    { at: 1200, press: true, set: { focused: true } },
    ...typing<FormState>("email", "asha@acme", 1500, 80),
    { at: 2500, set: { status: "error" } },
    ...typing<FormState>("email", ".co", 3900, 110, "asha@acme"),
    { at: 4300, set: { status: "valid" } },
    { at: 4800, point: "create" },
    { at: 5400, press: true, set: { focused: false, sending: true } },
    { at: 6500, set: { sending: false, done: true } },
    { at: 7100, point: "rest" },
  ] satisfies Beat<FormState>[],
};

/**
 * The form tile: two real Fields with floating labels and the submit Button. The email field's
 * error waits, as it does for a person, until the field has been left; here the script marks it.
 */
export function FormTile({ tile }: { tile: BentoTile }) {
  const picture = useRef<HTMLDivElement>(null);
  const email = useRef<HTMLInputElement>(null);
  const frame = useLoop(picture, formScript);
  const { focused, status, sending, done } = frame.state;

  // A Field shows its error once the field is done with; an invalid event tells it so.
  useEffect(() => {
    if (status === "error") email.current?.dispatchEvent(new Event("invalid", { bubbles: false }));
  }, [status]);

  return (
    <Tile
      tile={tile}
      pictureRef={picture}
      playing={frame.playing}
      className="xl:col-span-4"
      pictureClassName="max-md:h-[18.5rem]"
    >
      {/* A new lap starts a fresh form, so the error waits again. */}
      <form
        key={frame.state.email === "" ? "fresh" : "filled"}
        noValidate
        className="absolute inset-x-6 bottom-6 flex flex-col gap-3"
      >
        <Field label="Full name" labelPlacement="floating">
          <Input readOnly value="Asha Rao" />
        </Field>
        <Field
          label="Work email"
          labelPlacement="floating"
          description="We'll send a link to confirm it"
          error={status === "error" ? "Add the domain, like name@company.com" : undefined}
          data-target="email"
          data-target-x="0.3"
          data-target-y="0.3"
        >
          <Input
            ref={email}
            readOnly
            type="email"
            value={frame.state.email}
            end={
              status === "valid" ? <Icon name="circle-check" className="text-success" /> : undefined
            }
            className={focused && status !== "error" ? "border-ring! shadow-focus-halo!" : ""}
          />
        </Field>
        <Button
          data-target="create"
          loading={sending}
          startIcon={done ? <Icon name="check" /> : undefined}
          className={`mt-1 w-full ${done ? "bg-success! text-primary-foreground!" : ""}`}
        >
          {done ? "Account created" : sending ? "Creating account" : "Create account"}
        </Button>
        <p className="text-center text-[0.8125rem] text-muted-foreground">
          Already have an account? <b className="font-medium text-foreground">Sign in</b>
        </p>
      </form>
      <span data-target="rest" className="absolute end-10 bottom-6 size-px" />
      <Pointer scope={picture} frame={frame} />
    </Tile>
  );
}
