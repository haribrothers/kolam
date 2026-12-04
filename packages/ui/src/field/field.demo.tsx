"use client";

import { useState } from "react";
import { Input } from "../input";
import { Field } from ".";

const fullEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function FieldDemo() {
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("maya");
  return (
    <form className="flex max-w-sm flex-col gap-5" onSubmit={(event) => event.preventDefault()}>
      <Field label="Display name" description="Shown on your profile and invoices.">
        <Input defaultValue="Maya Iyer" />
      </Field>
      <Field
        label="Work email"
        required
        error={fullEmail.test(email) ? undefined : "Enter a full email address"}
      >
        <Input
          type="email"
          placeholder="you@company.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </Field>
      <Field label="Password" description="At least 12 characters.">
        <Input type="password" />
      </Field>
      <Field label="Username" description="Letters, numbers and dashes.">
        <Input
          maxLength={20}
          value={username}
          onChange={(event) => setUsername(event.target.value)}
        />
      </Field>
      <Field label="Team ID" description="Set by your admin.">
        <Input defaultValue="acme-7c1" disabled />
      </Field>
      <Field label="Name" orientation="horizontal">
        <Input defaultValue="Maya Iyer" />
      </Field>
    </form>
  );
}
