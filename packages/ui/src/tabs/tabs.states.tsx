import type { ReactNode } from "react";
import { Tabs, TabsList, TabsPanel, TabsTab } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      <div className="flex flex-col gap-3">{children}</div>
    </section>
  );
}

function Panels({ values }: { values: string[] }) {
  return values.map((value) => <TabsPanel key={value} value={value} />);
}

/** Every state on the Tabs sheet: underline, counts, focus, disabled, pill and vertical. */
export function TabsStates() {
  return (
    <div className="grid max-w-5xl grid-cols-2 gap-4">
      <Panel label="underline">
        <Tabs defaultValue="overview">
          <TabsList aria-label="Project">
            <TabsTab value="overview">Overview</TabsTab>
            <TabsTab value="activity">Activity</TabsTab>
            <TabsTab value="settings">Settings</TabsTab>
          </TabsList>
          <Panels values={["overview", "activity", "settings"]} />
        </Tabs>
      </Panel>
      <Panel label="with counts">
        <Tabs defaultValue="open">
          <TabsList aria-label="Issues">
            <TabsTab value="open" count={12}>
              Open
            </TabsTab>
            <TabsTab value="closed">Closed</TabsTab>
            <TabsTab value="drafts" count={3}>
              Drafts
            </TabsTab>
          </TabsList>
          <Panels values={["open", "closed", "drafts"]} />
        </Tabs>
      </Panel>
      <Panel label="focus">
        <Tabs defaultValue="overview">
          <TabsList aria-label="Project">
            <TabsTab value="overview">Overview</TabsTab>
            <TabsTab value="activity" data-state-focus="">
              Activity
            </TabsTab>
            <TabsTab value="settings">Settings</TabsTab>
          </TabsList>
          <Panels values={["overview", "activity", "settings"]} />
        </Tabs>
      </Panel>
      <Panel label="disabled tab">
        <Tabs defaultValue="activity">
          <TabsList aria-label="Project">
            <TabsTab value="overview">Overview</TabsTab>
            <TabsTab value="activity">Activity</TabsTab>
            <TabsTab value="audit" disabled>
              Audit
            </TabsTab>
          </TabsList>
          <Panels values={["overview", "activity", "audit"]} />
        </Tabs>
      </Panel>
      <Panel label="pill">
        <Tabs defaultValue="account" variant="pill">
          <TabsList aria-label="Account settings">
            <TabsTab value="account">Account</TabsTab>
            <TabsTab value="billing">Billing</TabsTab>
            <TabsTab value="team">Team</TabsTab>
          </TabsList>
          <Panels values={["account", "billing", "team"]} />
        </Tabs>
      </Panel>
      <Panel label="vertical">
        <Tabs defaultValue="general" orientation="vertical">
          <TabsList aria-label="Workspace settings">
            <TabsTab value="general">General</TabsTab>
            <TabsTab value="members">Members</TabsTab>
            <TabsTab value="billing">Billing</TabsTab>
          </TabsList>
          <Panels values={["general", "members", "billing"]} />
        </Tabs>
      </Panel>
      <Panel label="small">
        <Tabs defaultValue="overview" size="sm">
          <TabsList aria-label="Project">
            <TabsTab value="overview">Overview</TabsTab>
            <TabsTab value="activity">Activity</TabsTab>
          </TabsList>
          <Panels values={["overview", "activity"]} />
        </Tabs>
      </Panel>
      <Panel label="scrolling on a phone">
        <div className="max-w-60">
          <Tabs defaultValue="overview">
            <TabsList aria-label="Team sections">
              <TabsTab value="overview">Overview</TabsTab>
              <TabsTab value="activity">Activity</TabsTab>
              <TabsTab value="members">Members</TabsTab>
              <TabsTab value="billing">Billing</TabsTab>
              <TabsTab value="settings">Settings</TabsTab>
            </TabsList>
            <Panels values={["overview", "activity", "members", "billing", "settings"]} />
          </Tabs>
        </div>
      </Panel>
    </div>
  );
}
