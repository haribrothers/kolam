"use client";

import { useState } from "react";
import { Button } from "../button";
import { Input } from "../input";
import { Select, SelectItem } from "../select";
import { Field } from ".";

const fullEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function FieldFloatingLabelDemo() {
  const [email, setEmail] = useState("");
  return (
    // Each label sits inside its control and rises to the top edge on focus or once filled in.
    <form
      noValidate
      className="mx-auto flex w-full max-w-sm flex-col gap-4"
      onSubmit={(event) => event.preventDefault()}
    >
      <Field label="Full name" labelPlacement="floating">
        <Input autoComplete="name" defaultValue="Maya Iyer" />
      </Field>
      <Field
        label="Work email"
        labelPlacement="floating"
        required
        description="We send the invoice here."
        error={fullEmail.test(email) ? undefined : "Enter a full email address"}
      >
        <Input
          type="email"
          autoComplete="email"
          placeholder="you@company.example"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </Field>
      <Field label="Plan" labelPlacement="floating">
        <Select defaultValue="team">
          <SelectItem value="free">Free</SelectItem>
          <SelectItem value="pro">Pro</SelectItem>
          <SelectItem value="team">Team</SelectItem>
        </Select>
      </Field>
      <Field label="Team size" labelPlacement="floating">
        <Select>
          <SelectItem value="1-10">1 to 10</SelectItem>
          <SelectItem value="11-50">11 to 50</SelectItem>
          <SelectItem value="51+">51 or more</SelectItem>
        </Select>
      </Field>
      <Button type="submit" className="self-start">
        Continue
      </Button>
    </form>
  );
}
