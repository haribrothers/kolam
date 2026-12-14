"use client";

import { Tabs, TabsList, TabsPanel, type TabsProps, TabsTab } from ".";

const many = [
  "Overview",
  "Activity",
  "Members",
  "Billing",
  "Integrations",
  "Security",
  "Webhooks",
  "Settings",
];

function Body({ children }: { children: string }) {
  return <p className="py-2 text-muted-foreground text-sm">{children}</p>;
}

export function TabsDemo(preview: Partial<TabsProps>) {
  return (
    <div className="flex max-w-2xl flex-col gap-10">
      <Tabs defaultValue="overview" {...preview}>
        <TabsList aria-label="Project">
          <TabsTab value="overview">Overview</TabsTab>
          <TabsTab value="activity">Activity</TabsTab>
          <TabsTab value="settings">Settings</TabsTab>
          <TabsTab value="audit" disabled>
            Audit
          </TabsTab>
        </TabsList>
        <TabsPanel value="overview">
          <Body>Overview: three components changed this week.</Body>
        </TabsPanel>
        <TabsPanel value="activity">
          <Body>Activity: Asha published the theme.</Body>
        </TabsPanel>
        <TabsPanel value="settings">
          <Body>Settings: name, slug and visibility.</Body>
        </TabsPanel>
        <TabsPanel value="audit">
          <Body>Audit: available on the Team plan.</Body>
        </TabsPanel>
      </Tabs>

      <Tabs defaultValue="open" activationMode="manual" size="sm">
        <TabsList aria-label="Issues">
          <TabsTab value="open" count={12}>
            Open
          </TabsTab>
          <TabsTab value="closed">Closed</TabsTab>
          <TabsTab value="drafts" count={3}>
            Drafts
          </TabsTab>
        </TabsList>
        <TabsPanel value="open">
          <Body>12 open issues</Body>
        </TabsPanel>
        <TabsPanel value="closed">
          <Body>No closed issues yet</Body>
        </TabsPanel>
        <TabsPanel value="drafts">
          <Body>3 drafts</Body>
        </TabsPanel>
      </Tabs>

      <Tabs defaultValue="account" variant="pill">
        <TabsList aria-label="Account settings">
          <TabsTab value="account">Account</TabsTab>
          <TabsTab value="billing">Billing</TabsTab>
          <TabsTab value="team">Team</TabsTab>
        </TabsList>
        <TabsPanel value="account">
          <Body>Your name and email</Body>
        </TabsPanel>
        <TabsPanel value="billing">
          <Body>Plan and invoices</Body>
        </TabsPanel>
        <TabsPanel value="team">
          <Body>People in your team</Body>
        </TabsPanel>
      </Tabs>

      <Tabs defaultValue="general" orientation="vertical">
        <TabsList aria-label="Workspace settings">
          <TabsTab value="general">General</TabsTab>
          <TabsTab value="members">Members</TabsTab>
          <TabsTab value="billing">Billing</TabsTab>
        </TabsList>
        <TabsPanel value="general">
          <Body>Workspace name and icon</Body>
        </TabsPanel>
        <TabsPanel value="members">
          <Body>Invite and remove people</Body>
        </TabsPanel>
        <TabsPanel value="billing">
          <Body>Plan, seats and invoices</Body>
        </TabsPanel>
      </Tabs>

      <div className="max-w-xs" data-testid="narrow-tabs">
        <Tabs defaultValue="Overview">
          <TabsList aria-label="Team sections">
            {many.map((name) => (
              <TabsTab key={name} value={name}>
                {name}
              </TabsTab>
            ))}
          </TabsList>
          {many.map((name) => (
            <TabsPanel key={name} value={name}>
              <Body>{name}</Body>
            </TabsPanel>
          ))}
        </Tabs>
      </div>
    </div>
  );
}
