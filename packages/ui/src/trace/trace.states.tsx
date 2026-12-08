import type { ReactNode } from "react";
import {
  BookIcon,
  GlobeIcon,
  PencilIcon,
  SearchIcon,
  SparkleIcon,
  ToolIcon,
} from "../../demo/icons";
import { Trace } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      {children}
    </section>
  );
}

/** Every state on the Chat & code sheet: running, a tool call opened, an error and a subagent. */
export function TraceStates() {
  return (
    <div className="grid max-w-5xl grid-cols-2 gap-4">
      <Panel label="running">
        <Trace
          aria-label="Running"
          steps={[
            {
              id: "search",
              icon: <SearchIcon />,
              title: "Searched the docs",
              description: "seat limits",
              duration: "1.2 s",
              status: "done",
              output: "3 pages: Plans, Team seats, Billing FAQ",
            },
            {
              id: "read",
              icon: <BookIcon />,
              title: "Read 3 pages",
              duration: "0.8 s",
              status: "done",
            },
            { id: "write", icon: <PencilIcon />, title: "Writing the answer", status: "running" },
          ]}
        />
      </Panel>
      <Panel label="expanded · tool call">
        <Trace
          aria-label="Tool call"
          open={["search_docs"]}
          steps={[
            {
              id: "search_docs",
              icon: <ToolIcon />,
              title: "search_docs",
              description: "Tool call",
              duration: "1.2 s",
              status: "done",
              input: { query: "seat limits", limit: 5 },
              output: "3 pages: Plans, Team seats, Billing FAQ",
            },
          ]}
        />
      </Panel>
      <Panel label="error">
        <Trace
          aria-label="Error"
          steps={[
            {
              id: "invoice",
              icon: <ToolIcon />,
              title: "fetch_invoice",
              description: "Couldn't reach api.acme.dev. Timed out after 30 s.",
              duration: "30 s",
              status: "failed",
            },
            { id: "summary", icon: <PencilIcon />, title: "Write the summary", status: "skipped" },
          ]}
        />
      </Panel>
      <Panel label="nested · subagent">
        <Trace
          aria-label="Subagent"
          open={["research"]}
          steps={[
            {
              id: "research",
              icon: <SparkleIcon />,
              title: "Research agent",
              description: "4 steps",
              duration: "6.1 s",
              status: "done",
              steps: [
                {
                  id: "web",
                  icon: <GlobeIcon />,
                  title: "Searched the web",
                  duration: "2.0 s",
                  status: "done",
                },
                {
                  id: "sources",
                  icon: <BookIcon />,
                  title: "Read 5 sources",
                  duration: "3.4 s",
                  status: "done",
                },
              ],
            },
            {
              id: "compare",
              icon: <PencilIcon />,
              title: "Wrote the comparison",
              status: "pending",
            },
          ]}
        />
      </Panel>
      <Panel label="compact">
        <Trace
          aria-label="Compact"
          variant="compact"
          steps={[
            {
              id: "search",
              icon: <SearchIcon />,
              title: "Searched the docs",
              description: "seat limits",
              duration: "1.2 s",
              status: "done",
            },
            { id: "write", icon: <PencilIcon />, title: "Writing the answer", status: "running" },
          ]}
        />
      </Panel>
    </div>
  );
}
