"use client";

import { Tabs, TabsList, TabsPanel, type TabsProps, TabsTab } from ".";

/** One Tabs with exactly the props the docs preview sets. */
export function TabsPlayground(props: Partial<TabsProps>) {
  return (
    <div className="flex w-full max-w-2xl flex-col">
      <Tabs defaultValue="overview" {...props}>
        <TabsList aria-label="Project">
          <TabsTab value="overview">Overview</TabsTab>
          <TabsTab value="activity">Activity</TabsTab>
          <TabsTab value="settings">Settings</TabsTab>
        </TabsList>
        <TabsPanel value="overview">
          <p className="py-2 text-muted-foreground text-sm">Three components changed this week.</p>
        </TabsPanel>
        <TabsPanel value="activity">
          <p className="py-2 text-muted-foreground text-sm">Ravi published a theme.</p>
        </TabsPanel>
        <TabsPanel value="settings">
          <p className="py-2 text-muted-foreground text-sm">Name, members and billing.</p>
        </TabsPanel>
      </Tabs>
    </div>
  );
}
