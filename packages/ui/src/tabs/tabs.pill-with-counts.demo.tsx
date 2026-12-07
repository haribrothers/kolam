"use client";

import { Tabs, TabsList, TabsPanel, TabsTab } from ".";

const tickets = [
  { title: "Checkout button does nothing on Safari", from: "Saffron Cafe", status: "open" },
  { title: "Invoice shows the wrong address", from: "Nila Studios", status: "open" },
  { title: "Can't add a second admin", from: "Indigo Prints", status: "waiting" },
  { title: "Export to CSV is missing a column", from: "Lotus Labs", status: "solved" },
  { title: "Password reset email never arrives", from: "Kaveri Foods", status: "solved" },
];

const views = [
  { value: "open", label: "Open" },
  { value: "waiting", label: "Waiting" },
  { value: "solved", label: "Solved" },
];

export function TabsPillWithCountsDemo() {
  return (
    <Tabs defaultValue="open" variant="pill" className="mx-auto w-full max-w-md">
      <TabsList aria-label="Support tickets">
        {views.map((view) => (
          <TabsTab
            key={view.value}
            value={view.value}
            count={tickets.filter((ticket) => ticket.status === view.value).length}
          >
            {view.label}
          </TabsTab>
        ))}
      </TabsList>
      {views.map((view) => (
        <TabsPanel key={view.value} value={view.value}>
          <ul className="mt-3 flex flex-col rounded-card border border-border bg-surface text-sm">
            {tickets
              .filter((ticket) => ticket.status === view.value)
              .map((ticket) => (
                <li key={ticket.title} className="border-border border-b p-3 last:border-b-0">
                  <p className="font-medium">{ticket.title}</p>
                  <p className="text-muted-foreground text-xs">{ticket.from}</p>
                </li>
              ))}
          </ul>
        </TabsPanel>
      ))}
    </Tabs>
  );
}
