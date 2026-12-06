"use client";

import { Switch } from ".";

export function SwitchNotificationPreferencesDemo() {
  return (
    <section
      aria-labelledby="switch-notifications-title"
      className="mx-auto w-full max-w-md rounded-card border border-border bg-surface"
    >
      <h2 id="switch-notifications-title" className="border-border border-b p-4 font-medium">
        Notifications
      </h2>
      {/* A description puts the switch at the end of the row, so a list of them lines up. */}
      <div className="flex flex-col gap-5 p-4">
        <Switch
          label="Comments"
          description="When someone replies to you or mentions you."
          defaultChecked
        />
        <Switch
          label="Project updates"
          description="When a project you follow is published."
          defaultChecked
        />
        <Switch label="Weekly summary" description="One email on Monday morning." />
        <Switch
          label="Security alerts"
          description="Always on, to keep your account safe."
          defaultChecked
          disabled
        />
      </div>
    </section>
  );
}
