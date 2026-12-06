"use client";

import { Tabs, TabsList, TabsPanel, TabsTab } from ".";

const sections = [
  {
    value: "general",
    label: "General",
    title: "General",
    body: "The workspace name, web address and time zone. Everyone in Acme sees these.",
  },
  {
    value: "members",
    label: "Members",
    title: "Members",
    body: "24 people have access. Owners can invite people and change their roles.",
  },
  {
    value: "domains",
    label: "Domains",
    title: "Domains",
    body: "Pages are published at acme.example. Add another domain to publish there too.",
  },
  {
    value: "export",
    label: "Export",
    title: "Export your data",
    body: "Download every page, comment and file as a single archive.",
  },
];

export function TabsVerticalDemo() {
  return (
    // A vertical list suits more sections than fit in a row; Up and Down move between tabs.
    <Tabs defaultValue="general" orientation="vertical" className="mx-auto w-full max-w-xl">
      <TabsList aria-label="Workspace settings">
        {sections.map((section) => (
          <TabsTab key={section.value} value={section.value}>
            {section.label}
          </TabsTab>
        ))}
      </TabsList>
      {sections.map((section) => (
        <TabsPanel key={section.value} value={section.value}>
          <h2 className="font-medium">{section.title}</h2>
          <p className="mt-1 text-muted-foreground text-sm">{section.body}</p>
        </TabsPanel>
      ))}
    </Tabs>
  );
}
