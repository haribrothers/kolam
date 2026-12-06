"use client";

import { useState } from "react";
import { Button } from "../button";
import { Input } from "../input";
import { Field } from ".";

const fullEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function FieldSignUpFormDemo() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [created, setCreated] = useState(false);
  const errors = {
    name: name.trim() ? undefined : "Enter your name",
    email: fullEmail.test(email) ? undefined : "Enter a full email address",
    password: password.length >= 12 ? undefined : "Use at least 12 characters",
  };
  return (
    // Each error shows once its field has been left, and all of them on submit.
    <form
      noValidate
      className="mx-auto flex w-full max-w-sm flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        setCreated(!errors.name && !errors.email && !errors.password);
      }}
    >
      <Field label="Name" required error={errors.name}>
        <Input autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} />
      </Field>
      <Field label="Work email" required error={errors.email}>
        <Input
          type="email"
          autoComplete="email"
          placeholder="you@company.example"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </Field>
      <Field
        label="Password"
        required
        description="At least 12 characters."
        error={errors.password}
      >
        <Input
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </Field>
      <Button type="submit" className="self-start">
        Create account
      </Button>
      <p role="status" className="text-muted-foreground text-sm">
        {created ? "Account created" : null}
      </p>
    </form>
  );
}
