"use client";

import { useState } from "react";
import { Label } from "../label";
import { Input } from ".";

const fullEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function InputValidationOnBlurDemo() {
  const [email, setEmail] = useState("vikram@acme");
  // The error waits until the person leaves the field, so it never shows mid-typing.
  const [touched, setTouched] = useState(true);
  const invalid = touched && !fullEmail.test(email);
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-2">
      <Label htmlFor="input-validation-email" required>
        Work email
      </Label>
      <Input
        id="input-validation-email"
        type="email"
        required
        value={email}
        invalid={invalid}
        aria-describedby={invalid ? "input-validation-error" : "input-validation-hint"}
        onChange={(event) => {
          setEmail(event.target.value);
          setTouched(false);
        }}
        onBlur={() => setTouched(true)}
      />
      {invalid ? (
        <p id="input-validation-error" className="text-danger-text text-xs">
          Enter a full email address, such as vikram@acme.example
        </p>
      ) : (
        <p id="input-validation-hint" className="text-muted-foreground text-xs">
          We send sign-in links to this address.
        </p>
      )}
    </div>
  );
}
