"use client";

import { Checkbox } from ".";

export function CheckboxWithDescriptionsDemo() {
  return (
    <fieldset className="mx-auto flex w-full max-w-sm flex-col gap-4">
      <legend className="mb-4 font-medium text-sm">Email me when</legend>
      <Checkbox
        name="emails"
        value="mentions"
        label="Someone mentions me"
        description="In a comment or a page."
        defaultChecked
      />
      <Checkbox
        name="emails"
        value="invites"
        label="I'm invited to a project"
        description="With a link to accept or decline."
        defaultChecked
      />
      <Checkbox
        name="emails"
        value="digest"
        label="The weekly summary is ready"
        description="One email on Monday morning."
      />
      <Checkbox
        name="emails"
        value="security"
        label="A new device signs in"
        description="Always on, to keep your account safe."
        defaultChecked
        disabled
      />
    </fieldset>
  );
}
