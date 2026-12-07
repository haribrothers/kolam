"use client";

import { Button } from "../button";
import { Input } from "../input";
import { Field } from ".";

export function FieldHorizontalSettingsDemo() {
  return (
    <form
      className="mx-auto flex w-full max-w-xl flex-col gap-5"
      onSubmit={(event) => event.preventDefault()}
    >
      {/* Labels sit beside their controls from 640 px and stack above them on phones. */}
      <Field label="Workspace name" orientation="horizontal">
        <Input defaultValue="Acme" />
      </Field>
      <Field
        label="Web address"
        orientation="horizontal"
        description="Lowercase letters, numbers and dashes."
      >
        <Input defaultValue="acme-shop" maxLength={24} />
      </Field>
      <Field label="Owner" orientation="horizontal" description="Only the owner can change this.">
        <Input defaultValue="vikram@acme.example" disabled />
      </Field>
      <div className="flex justify-end">
        <Button type="submit">Save changes</Button>
      </div>
    </form>
  );
}
