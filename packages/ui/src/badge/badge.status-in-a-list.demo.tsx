"use client";

import { Badge } from ".";

const deployments = [
  { name: "acme-website", detail: "Deployed 4 minutes ago", status: "Live", tone: "success" },
  { name: "acme-docs", detail: "Started 1 minute ago", status: "Building", tone: "info" },
  { name: "acme-shop", detail: "Paused by Vikram Rao", status: "Paused", tone: "warning" },
  { name: "acme-blog", detail: "Failed 2 hours ago", status: "Failed", tone: "danger" },
] as const;

export function BadgeStatusInAListDemo() {
  return (
    <ul className="mx-auto flex w-full max-w-md flex-col rounded-card border border-border bg-surface">
      {deployments.map((deployment) => (
        <li
          key={deployment.name}
          className="flex items-center justify-between gap-3 border-border border-b p-3 last:border-b-0"
        >
          <div className="min-w-0">
            <p className="truncate font-medium text-sm">{deployment.name}</p>
            <p className="truncate text-muted-foreground text-xs">{deployment.detail}</p>
          </div>
          {/* The word carries the status; the colour and dot only back it up. */}
          <Badge variant={deployment.tone} dot className="shrink-0">
            {deployment.status}
          </Badge>
        </li>
      ))}
    </ul>
  );
}
