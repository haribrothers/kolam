"use client";

import { Button } from "../button";
import { Field } from "../field";
import { Input } from "../input";
import { Switch } from "../switch";
import { Tabs, TabsList, TabsPanel, TabsTab } from ".";

export function TabsSettingsSectionsDemo() {
  return (
    <Tabs defaultValue="profile" className="mx-auto w-full max-w-md">
      <TabsList aria-label="Account settings">
        <TabsTab value="profile">Profile</TabsTab>
        <TabsTab value="notifications">Notifications</TabsTab>
        <TabsTab value="security">Security</TabsTab>
      </TabsList>
      {/* These panels start with a control, so the panel itself isn't an extra Tab stop. */}
      <TabsPanel value="profile" focusable={false}>
        <form className="flex flex-col gap-4 pt-4" onSubmit={(event) => event.preventDefault()}>
          <Field label="Display name">
            <Input defaultValue="Vikram Rao" />
          </Field>
          <Field label="Email" description="Managed by your organisation.">
            <Input type="email" defaultValue="vikram@acme.example" disabled />
          </Field>
          <Button type="submit" className="self-start">
            Save profile
          </Button>
        </form>
      </TabsPanel>
      <TabsPanel value="notifications" focusable={false}>
        <div className="flex flex-col gap-5 pt-4">
          <Switch label="Comments" description="Replies and mentions." defaultChecked />
          <Switch label="Weekly summary" description="One email on Monday morning." />
        </div>
      </TabsPanel>
      <TabsPanel value="security" focusable={false}>
        <form className="flex flex-col gap-4 pt-4" onSubmit={(event) => event.preventDefault()}>
          <Field label="Current password">
            <Input type="password" autoComplete="current-password" />
          </Field>
          <Field label="New password" description="At least 12 characters.">
            <Input type="password" autoComplete="new-password" />
          </Field>
          <Button type="submit" className="self-start">
            Change password
          </Button>
        </form>
      </TabsPanel>
    </Tabs>
  );
}
